import express from 'express';
import { store, logActivity } from '../config/store.js';
import { protect, authorizeRoles } from '../middleware/auth.js';
import { autoCreateInvoiceForProject } from '../utils/invoiceGenerator.js';

const router = express.Router();

router.get('/', protect, async (req, res) => {
  try {
    const projects = await store.find('projects', {}, '-createdAt');
    if (req.user.role === 'developer') {
      const filtered = req.query.mine === 'true'
        ? projects.filter((p) => (p.assignedDevs || []).includes(req.user._id))
        : projects;
      return res.json(
        filtered.map(({ budget, paidAmount, pmBudget, ...devSafe }) => ({
          ...devSafe,
          developerBudget: Number(devSafe.developerBudget) || 0,
        }))
      );
    }
    res.json(projects);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', protect, authorizeRoles('pm', 'owner', 'cofounder'), async (req, res) => {
  try {
    const isExecutive = req.user.role === 'owner' || req.user.role === 'cofounder';
    const assignedDevs = isExecutive && Array.isArray(req.body.assignedDevs) ? req.body.assignedDevs : [];
    const dealFinalized = Boolean(req.body.dealFinalized);
    const handoffToRole = ['cofounder', 'owner'].includes(req.body.handoffToRole)
      ? req.body.handoffToRole
      : '';

    let handoffStatus = 'Intake';
    if (assignedDevs.length > 0) {
      handoffStatus = 'Assigned to Developers';
    } else if (dealFinalized && handoffToRole === 'cofounder') {
      handoffStatus = 'Submitted to Co-Founder';
    } else if (dealFinalized && handoffToRole === 'owner') {
      handoffStatus = 'Submitted to Founder';
    }

    const created = await store.create('projects', {
      ...req.body,
      budget: Number(req.body.budget) || 0,
      developerBudget: isExecutive ? Number(req.body.developerBudget) || 0 : 0,
      pmBudget: Number(req.body.pmBudget) || 0,
      paidAmount: Number(req.body.paidAmount) || 0,
      assignedDevs,
      dealFinalized,
      handoffToRole,
      handoffStatus,
      handedOffByName: dealFinalized ? req.user.name : '',
      handedOffAt: dealFinalized ? new Date().toISOString() : '',
      pmId: req.body.pmId || req.user._id,
    });

    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: dealFinalized ? 'Finalized Deal & Submitted Project' : 'Created Project Intake',
      entityType: 'project',
      entityTitle: created.title,
      details: `Client: ${created.clientName} • Budget: $${created.budget}`,
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PM finalizes deal and hands project off to Co-Founder or Founder for developer assignment
router.post(
  '/:id/handoff',
  protect,
  authorizeRoles('pm', 'owner', 'cofounder'),
  async (req, res) => {
    try {
      const existing = await store.findById('projects', req.params.id);
      if (!existing) return res.status(404).json({ message: 'Project not found' });

      const targetRole = req.body.handoffToRole === 'owner' ? 'owner' : 'cofounder';
      const handoffStatus =
        targetRole === 'owner' ? 'Submitted to Founder' : 'Submitted to Co-Founder';

      const updated = await store.updateById('projects', req.params.id, {
        dealFinalized: true,
        handoffToRole: targetRole,
        handoffStatus,
        status: existing.status === 'Discovery' ? 'Deal Finalized' : existing.status,
        handedOffByName: req.user.name,
        handedOffAt: new Date().toISOString(),
      });

      await logActivity({
        actorName: req.user.name,
        actorRole: req.user.role,
        action: `Deal Finalized → Handed Off to ${targetRole === 'owner' ? 'Founder' : 'Co-Founder'}`,
        entityType: 'project',
        entityTitle: updated.title,
        details: `Ready for developer assignment`,
      });

      res.json(updated);
    } catch (err) {
      res.status(400).json({ message: err.message });
    }
  }
);

const updateProjectHandler = async (req, res) => {
  try {
    const isExecutive = req.user.role === 'owner' || req.user.role === 'cofounder';
    const existing = await store.findById('projects', req.params.id);
    if (!existing) return res.status(404).json({ message: 'Project not found' });

    const patch = { ...req.body };
    if (req.user.role === 'developer') {
      delete patch.budget;
      delete patch.developerBudget;
      delete patch.pmBudget;
      delete patch.paidAmount;
    } else {
      if (patch.budget !== undefined) patch.budget = Number(patch.budget) || 0;
      if (patch.developerBudget !== undefined) patch.developerBudget = Number(patch.developerBudget) || 0;
      if (patch.pmBudget !== undefined) patch.pmBudget = Number(patch.pmBudget) || 0;
      if (patch.paidAmount !== undefined) patch.paidAmount = Number(patch.paidAmount) || 0;
    }
    if (!isExecutive) {
      delete patch.assignedDevs;
    } else if (Array.isArray(patch.assignedDevs)) {
      patch.handoffStatus =
        patch.assignedDevs.length > 0
          ? 'Assigned to Developers'
          : existing.handoffStatus || 'Intake';
      if (patch.assignedDevs.length > 0 && (existing.status === 'Discovery' || existing.status === 'Deal Finalized')) {
        patch.status = patch.status || 'In Progress';
      }
    }

    const updated = await store.updateById('projects', req.params.id, patch);

    if (updated.status === 'Completed' && existing.status !== 'Completed') {
      await autoCreateInvoiceForProject(updated, req.user);
    }

    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action:
        updated.status === 'Cancelled' && existing.status !== 'Cancelled'
          ? 'Cancelled Project'
          : isExecutive && Array.isArray(req.body.assignedDevs)
            ? 'Assigned Developers to Project'
            : 'Updated Project',
      entityType: 'project',
      entityTitle: updated.title,
      details: `Status: ${updated.status} • Progress: ${updated.progress}%`,
    });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

router.patch('/:id', protect, authorizeRoles('developer', 'pm', 'owner', 'cofounder'), updateProjectHandler);
router.put('/:id', protect, authorizeRoles('developer', 'pm', 'owner', 'cofounder'), updateProjectHandler);

router.delete('/:id', protect, authorizeRoles('developer', 'pm', 'owner', 'cofounder'), async (req, res) => {
  try {
    const removed = await store.deleteById('projects', req.params.id);
    if (!removed) return res.status(404).json({ message: 'Project not found' });
    const relatedTasks = await store.find('tasks', { projectId: req.params.id });
    await Promise.all(relatedTasks.map((t) => store.deleteById('tasks', t._id)));
    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Deleted Project',
      entityType: 'project',
      entityTitle: removed.title,
    });
    res.json({ message: 'Project deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
