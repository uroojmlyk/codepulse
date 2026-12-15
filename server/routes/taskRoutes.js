import express from 'express';
import { store, logActivity } from '../config/store.js';
import { protect, authorizeRoles } from '../middleware/auth.js';
import { autoCreateInvoiceForMilestone } from '../utils/invoiceGenerator.js';

const router = express.Router();

router.get('/', protect, async (req, res) => {
  try {
    const tasks = await store.find('tasks', {}, '-createdAt');
    let filtered = tasks;
    if (req.query.projectId) {
      filtered = filtered.filter((t) => t.projectId === req.query.projectId);
    }
    if (req.user.role === 'developer' && req.query.mine === 'true') {
      filtered = filtered.filter((t) => t.assigneeId === req.user._id);
    }
    res.json(filtered);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    const created = await store.create('tasks', {
      ...req.body,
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

    let allowedUpdates = req.body;
    if (req.user.role === 'developer') {
      const { status, loggedHours, branchOrDeliverable } = req.body;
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
    res.json(updated);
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
