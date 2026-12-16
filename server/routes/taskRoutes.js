import express from 'express';
import { store, logActivity } from '../config/store.js';
import { protect, authorizeRoles } from '../middleware/auth.js';
import { autoCreateInvoiceForMilestone } from '../utils/invoiceGenerator.js';

const router = express.Router();

function computeMilestoneLocks(allTasks, allInvoices) {
  const byProject = {};
  for (const t of allTasks) {
    if (!byProject[t.projectId]) byProject[t.projectId] = [];
    byProject[t.projectId].push(t);
  }
  const lockMap = {};
  for (const projId of Object.keys(byProject)) {
    const sorted = byProject[projId].sort(
      (a, b) =>
        (Number(a.milestoneOrder) || 999) - (Number(b.milestoneOrder) || 999) ||
        new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
    );
    sorted.forEach((tk, idx) => {
      if (idx === 0) {
        lockMap[tk._id] = { isLocked: false, lockedReason: '', order: Number(tk.milestoneOrder) || 1 };
      } else {
        const prev = sorted[idx - 1];
        const prevPaidInv = allInvoices.find(
          (i) => i.invoiceCategory !== 'payout' && i.taskId === prev._id && i.status === 'Paid'
        );
        const prevCleared = prev.clientApprovalStatus === 'Approved & Paid' || Boolean(prevPaidInv);
        lockMap[tk._id] = {
          isLocked: !prevCleared,
          lockedReason: prevCleared
            ? ''
            : `Locked until Milestone #${Number(prev.milestoneOrder) || idx} ("${prev.title}") is approved and paid by client.`,
          order: Number(tk.milestoneOrder) || idx + 1,
        };
      }
    });
  }
  return lockMap;
}

router.get('/', protect, async (req, res) => {
  try {
    const [tasks, invoices] = await Promise.all([
      store.find('tasks', {}, 'createdAt'),
      store.find('invoices', {}, '-createdAt'),
    ]);
    const lockMap = computeMilestoneLocks(tasks, invoices);

    let filtered = tasks.map((t) => {
      const dDays = Math.max(Number(t.durationDays) || 7, 1);
      const daysLeft =
        t.startedAt && t.dueDate
          ? Math.ceil((new Date(t.dueDate).getTime() - Date.now()) / 86400000)
          : null;
      return {
        ...t,
        durationDays: dDays,
        timingStatus: t.timingStatus || (lockMap[t._id]?.isLocked ? 'Waiting' : 'Active'),
        daysRemaining: daysLeft,
        milestoneOrder: lockMap[t._id]?.order || Number(t.milestoneOrder) || 1,
        isLocked: Boolean(lockMap[t._id]?.isLocked),
        lockedReason: lockMap[t._id]?.lockedReason || '',
      };
    });
    filtered.sort(
      (a, b) =>
        (Number(a.milestoneOrder) || 999) - (Number(b.milestoneOrder) || 999) ||
        new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
    );

    if (req.query.projectId) {
      filtered = filtered.filter((t) => t.projectId === req.query.projectId);
    }
    if (req.user.role === 'developer') {
      if (req.query.mine === 'true') {
        filtered = filtered.filter((t) => t.assigneeId === req.user._id);
      }
      filtered = filtered.map(({ milestoneAmount, pmMilestoneAmount, ...devSafe }) => ({
        ...devSafe,
        devMilestoneAmount: Number(devSafe.devMilestoneAmount) || 0,
      }));
    }
    res.json(filtered);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    const existingTasks = await store.find('tasks', { projectId: req.body.projectId }, 'createdAt');
    const nextOrder = Number(req.body.milestoneOrder) || existingTasks.length + 1;
    const dDays = Math.max(Number(req.body.durationDays) || 7, 1);
    const shouldStartNow = existingTasks.length === 0;
    const now = new Date();
    const created = await store.create('tasks', {
      ...req.body,
      milestoneOrder: nextOrder,
      durationDays: dDays,
      startedAt: shouldStartNow ? now.toISOString() : '',
      dueDate: shouldStartNow
        ? new Date(now.getTime() + dDays * 86400000).toISOString().slice(0, 10)
        : '',
      timingStatus: shouldStartNow ? 'Active' : 'Waiting',
      estimatedHours: Number(req.body.estimatedHours) || Math.max(dDays * 4, 8),
      milestoneAmount: Number(req.body.milestoneAmount) || 0,
      devMilestoneAmount: Number(req.body.devMilestoneAmount) || 0,
      pmMilestoneAmount: Number(req.body.pmMilestoneAmount) || 0,
      clientApprovalStatus: 'Pending',
      createdById: req.user._id,
      comments: [],
    });
    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Assigned Sprint Task',
      entityType: 'task',
      entityTitle: created.title,
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.patch('/:id', protect, async (req, res) => {
  try {
    const existing = await store.findById('tasks', req.params.id);
    if (!existing) return res.status(404).json({ message: 'Task not found' });

    const [projTasks, allInvoices] = await Promise.all([
      store.find('tasks', { projectId: existing.projectId }, 'createdAt'),
      store.find('invoices', {}, '-createdAt'),
    ]);
    const lockMap = computeMilestoneLocks(projTasks, allInvoices);
    const lockState = lockMap[existing._id] || { isLocked: false, lockedReason: '' };

    let allowedUpdates = req.body;
    if (req.user.role === 'developer') {
      const { status, loggedHours, branchOrDeliverable } = req.body;
      if (lockState.isLocked && status && status !== 'To Do') {
        return res.status(400).json({
          message: lockState.lockedReason || 'Previous milestone payment must be cleared by client before starting this milestone.',
        });
      }
      allowedUpdates = {};
      if (status !== undefined) allowedUpdates.status = status;
      if (loggedHours !== undefined) allowedUpdates.loggedHours = Number(loggedHours);
      if (branchOrDeliverable !== undefined) allowedUpdates.branchOrDeliverable = branchOrDeliverable;
    } else if (req.user.role === 'pm') {
      return res.status(403).json({
        message: 'Only the Founder or Co-Founder can assign or modify developer tasks',
      });
    }

    const updated = await store.updateById('tasks', req.params.id, allowedUpdates);

    if (updated.status === 'Done' && existing.status !== 'Done') {
      await autoCreateInvoiceForMilestone(updated, req.user);
    }

    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: `Updated Task (${updated.status})`,
      entityType: 'task',
      entityTitle: updated.title,
      details: updated.branchOrDeliverable ? `Artifact: ${updated.branchOrDeliverable}` : '',
    });
    res.json({
      ...updated,
      isLocked: lockState.isLocked,
      lockedReason: lockState.lockedReason,
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.post('/:id/comments', protect, async (req, res) => {
  try {
    const existing = await store.findById('tasks', req.params.id);
    if (!existing) return res.status(404).json({ message: 'Task not found' });
    const { text } = req.body;
    if (!text?.trim()) return res.status(400).json({ message: 'Comment text is required' });

    const comments = [
      ...(existing.comments || []),
      {
        authorName: req.user.name,
        authorRole: req.user.role,
        text: text.trim(),
        createdAt: new Date().toISOString(),
      },
    ];
    const updated = await store.updateById('tasks', req.params.id, { comments });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/:id', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    const removed = await store.deleteById('tasks', req.params.id);
    if (!removed) return res.status(404).json({ message: 'Task not found' });
    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
