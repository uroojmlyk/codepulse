import express from 'express';
import { store, logActivity } from '../config/store.js';
import { protect, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

// Public Client Portal: fetch source files sent to this client
router.get('/client-lookup', async (req, res) => {
  try {
    const q = String(req.query.email || '').trim().toLowerCase();
    if (!q) return res.json([]);
    const items = await store.find('deliverables', {}, '-createdAt');
    res.json(
      items.filter(
        (d) => d.stage === 'Sent to Client' && d.clientEmail?.toLowerCase() === q
      )
    );
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Internal role-filtered list
router.get('/', protect, async (req, res) => {
  try {
    const items = await store.find('deliverables', {}, '-createdAt');
    if (req.user.role === 'developer') {
      return res.json(items.filter((d) => d.submittedById === req.user._id));
    }
    if (req.user.role === 'pm') {
      return res.json(
        items.filter((d) => d.stage === 'Approved for PM' || d.stage === 'Sent to Client')
      );
    }
    // Owner & Co-Founder see all
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Step 1: Developer submits completed milestone/project source file to Owner or Co-Founder
router.post('/', protect, authorizeRoles('developer', 'cofounder', 'owner'), async (req, res) => {
  try {
    const { projectId, taskId = '', fileName, fileUrl = '', fileData = '', releaseNotes = '' } =
      req.body;

    if (!projectId || !fileName?.trim()) {
      return res.status(400).json({ message: 'Project and source file name are required' });
    }
    if (!fileUrl?.trim() && !fileData?.trim()) {
      return res.status(400).json({ message: 'Upload a source file or provide a repository/archive URL' });
    }

    const project = await store.findById('projects', projectId);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    let milestoneTitle = 'Full Project Source Build';
    if (taskId) {
      const task = await store.findById('tasks', taskId);
      if (task) milestoneTitle = task.title;
    }

    const created = await store.create('deliverables', {
      projectId: project._id,
      projectTitle: project.title,
      taskId,
      milestoneTitle,
      clientName: project.clientName,
      clientEmail: project.clientEmail || '',
      submittedById: req.user._id,
      submittedByName: req.user.name,
      fileName: fileName.trim(),
      fileUrl: fileUrl.trim(),
      fileData,
      releaseNotes: releaseNotes.trim(),
      stage: 'Pending Executive Review',
      reviewedByName: '',
      reviewedByRole: '',
      reviewNotes: '',
      reviewedAt: '',
      sentToClientByName: '',
      sentToClientAt: '',
    });

    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Submitted Source File for Owner/Co-Founder Review',
      entityType: 'deliverable',
      entityTitle: `${project.title} — ${created.fileName}`,
    });

    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Step 2: Owner or Co-Founder reviews source file -> approves for PM (or requests revision)
router.patch('/:id/review', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    const existing = await store.findById('deliverables', req.params.id);
    if (!existing) return res.status(404).json({ message: 'Deliverable not found' });

    const approve = req.body.decision !== 'revision';
    const nextStage = approve ? 'Approved for PM' : 'Revision Requested';

    const updated = await store.updateById('deliverables', req.params.id, {
      stage: nextStage,
      reviewedByName: req.user.name,
      reviewedByRole: req.user.role,
      reviewNotes: String(req.body.reviewNotes || '').trim(),
      reviewedAt: new Date().toISOString(),
    });

    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: approve
        ? 'Approved Source File → Sent to Project Manager'
        : 'Requested Source File Revision',
      entityType: 'deliverable',
      entityTitle: `${updated.projectTitle} — ${updated.fileName}`,
    });

    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Step 3: Project Manager sends approved source file to Client
router.post('/:id/send-to-client', protect, authorizeRoles('pm', 'owner', 'cofounder'), async (req, res) => {
  try {
    const existing = await store.findById('deliverables', req.params.id);
    if (!existing) return res.status(404).json({ message: 'Deliverable not found' });
    if (existing.stage !== 'Approved for PM' && req.user.role === 'pm') {
      return res.status(403).json({
        message: 'Source file must be reviewed and approved by Owner or Co-Founder first',
      });
    }

    const updated = await store.updateById('deliverables', req.params.id, {
      stage: 'Sent to Client',
      sentToClientByName: req.user.name,
      sentToClientAt: new Date().toISOString(),
    });

    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Delivered Source File to Client',
      entityType: 'deliverable',
      entityTitle: `${updated.projectTitle} → ${updated.clientName}`,
    });

    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Owner / Co-Founder: Edit or Delete any source deliverable
router.patch('/:id', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    const updated = await store.updateById('deliverables', req.params.id, req.body);
    if (!updated) return res.status(404).json({ message: 'Deliverable not found' });
    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Updated Source Deliverable',
      entityType: 'deliverable',
      entityTitle: `${updated.projectTitle} — ${updated.fileName}`,
    });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/:id', protect, authorizeRoles('developer', 'owner', 'cofounder'), async (req, res) => {
  try {
    const existing = await store.findById('deliverables', req.params.id);
    if (!existing) return res.status(404).json({ message: 'Deliverable not found' });
    if (req.user.role === 'developer' && existing.submittedById !== req.user._id) {
      return res.status(403).json({ message: 'You can only remove your own submitted source package' });
    }
    const removed = await store.deleteById('deliverables', req.params.id);
    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Deleted Source Deliverable',
      entityType: 'deliverable',
      entityTitle: `${removed.projectTitle} — ${removed.fileName}`,
    });
    res.json({ message: 'Deliverable deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
