import express from 'express';
import { store, logActivity } from '../config/store.js';
import { protect, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

// Public endpoint: Agency inquiry submission from website -> lands directly in PM Portal
router.post('/', async (req, res) => {
  try {
    const { name, email, company, serviceInterest, budgetRange, timeline, details } = req.body;
    if (!name || !email || !serviceInterest || !details) {
      return res.status(400).json({ message: 'Name, email, service, and project details are required' });
    }
    const created = await store.create('leads', {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      company: (company || '').trim(),
      serviceInterest,
      budgetRange: budgetRange || '$5k - $15k',
      timeline: timeline || '1-2 Months',
      details,
      status: 'New',
      workflowStage: 'PM Review',
      pmReviewNotes: '',
      reviewedByPmName: '',
      quotedBudget: 0,
      quotedTimeline: '',
      quotationDetails: '',
      quotedByFounderName: '',
      quotedAt: '',
      sentToClientAt: '',
      sentToClientByName: '',
    });
    await logActivity({
      actorName: name,
      actorRole: 'client',
      action: 'Submitted Project Inquiry → PM Inbox',
      entityType: 'lead',
      entityTitle: `${serviceInterest} (${company || email})`,
      details: `Budget: ${created.budgetRange}`,
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Public Client Portal lookup: lets client view quotations sent to them by PM
router.get('/client-lookup', async (req, res) => {
  try {
    const q = String(req.query.email || '').trim().toLowerCase();
    if (!q) return res.json([]);
    const leads = await store.find('leads', {}, '-createdAt');
    const matched = leads.filter(
      (l) =>
        l.email?.toLowerCase() === q &&
        ['Sent to Client', 'Deal Finalized'].includes(l.workflowStage)
    );
    res.json(matched);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/', protect, authorizeRoles('pm', 'owner', 'cofounder'), async (req, res) => {
  try {
    const leads = await store.find('leads', {}, '-createdAt');
    res.json(leads);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/:id', protect, authorizeRoles('pm', 'owner', 'cofounder'), async (req, res) => {
  try {
    const updated = await store.updateById('leads', req.params.id, req.body);
    if (!updated) return res.status(404).json({ message: 'Lead not found' });
    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: `Updated Lead Status (${updated.status})`,
      entityType: 'lead',
      entityTitle: `${updated.company || updated.name} — ${updated.serviceInterest}`,
    });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Step 1 -> 2: PM reviews client inquiry and forwards to Founder for quotation
router.post('/:id/send-to-founder', protect, authorizeRoles('pm', 'owner', 'cofounder'), async (req, res) => {
  try {
    const existing = await store.findById('leads', req.params.id);
    if (!existing) return res.status(404).json({ message: 'Lead not found' });

    const updated = await store.updateById('leads', req.params.id, {
      status: existing.status === 'New' ? 'Qualified' : existing.status,
      workflowStage: 'Pending Founder Quote',
      pmReviewNotes: req.body.pmReviewNotes || existing.pmReviewNotes || 'Reviewed by PM — awaiting Founder budget & timeline quotation.',
      reviewedByPmName: req.user.name,
      assignedPmId: req.user._id,
    });

    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Reviewed Inquiry → Sent to Founder for Quotation',
      entityType: 'lead',
      entityTitle: `${updated.company || updated.name} — ${updated.serviceInterest}`,
    });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Step 2 -> 3: Founder prepares complete quotation (budget + timeline + scope) and sends back to PM
router.post('/:id/founder-quote', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    const existing = await store.findById('leads', req.params.id);
    if (!existing) return res.status(404).json({ message: 'Lead not found' });

    const quotedBudget = Number(req.body.quotedBudget);
    const quotedTimeline = String(req.body.quotedTimeline || '').trim();
    const quotationDetails = String(req.body.quotationDetails || '').trim();

    if (!quotedBudget || !quotedTimeline) {
      return res.status(400).json({ message: 'Approved budget and timeline are required' });
    }

    const updated = await store.updateById('leads', req.params.id, {
      quotedBudget,
      quotedTimeline,
      quotationDetails,
      quotedByFounderName: req.user.name,
      quotedAt: new Date().toISOString(),
      workflowStage: 'Quote Ready for PM',
      status: 'Qualified',
    });

    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Issued Quotation (Budget & Timeline) → PM',
      entityType: 'lead',
      entityTitle: `${updated.company || updated.name} — $${quotedBudget.toLocaleString()} (${quotedTimeline})`,
    });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Step 3 -> 4: PM sends Founder's quotation to the Client
router.post('/:id/send-to-client', protect, authorizeRoles('pm', 'owner', 'cofounder'), async (req, res) => {
  try {
    const existing = await store.findById('leads', req.params.id);
    if (!existing) return res.status(404).json({ message: 'Lead not found' });
    if (!existing.quotedBudget || !existing.quotedTimeline) {
      return res.status(400).json({ message: 'Founder quotation (budget & timeline) must be set before sending to client' });
    }

    const updated = await store.updateById('leads', req.params.id, {
      workflowStage: 'Sent to Client',
      status: 'Proposal Sent',
      sentToClientAt: new Date().toISOString(),
      sentToClientByName: req.user.name,
    });

    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Sent Final Quotation to Client',
      entityType: 'lead',
      entityTitle: `${updated.name} (${updated.email})`,
      details: `$${Number(updated.quotedBudget).toLocaleString()} • ${updated.quotedTimeline}`,
    });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Finalize Deal -> Convert into Project & hand off to Co-Founder/Founder for developer assignment
router.post('/:id/convert', protect, authorizeRoles('pm', 'owner', 'cofounder'), async (req, res) => {
  try {
    const lead = await store.findById('leads', req.params.id);
    if (!lead) return res.status(404).json({ message: 'Lead not found' });

    const handoffToRole = req.body.handoffToRole === 'owner' ? 'owner' : 'cofounder';
    const budgetNum =
      Number(lead.quotedBudget) ||
      parseInt(String(lead.budgetRange).replace(/[^0-9]/g, ''), 10) * 1000 ||
      10000;

    const project = await store.create('projects', {
      title: req.body.title || `${lead.company || lead.name} — ${lead.serviceInterest}`,
      clientName: lead.company || lead.name,
      clientEmail: lead.email,
      serviceCategory: lead.serviceInterest,
      status: 'Deal Finalized',
      priority: 'High',
      budget: req.body.budget || budgetNum,
      paidAmount: 0,
      progress: 10,
      deadline: req.body.deadline || '2027-01-30',
      pmId: req.user._id,
      assignedDevs: [],
      dealFinalized: true,
      handoffToRole,
      handoffStatus: handoffToRole === 'owner' ? 'Submitted to Founder' : 'Submitted to Co-Founder',
      handedOffByName: req.user.name,
      handedOffAt: new Date().toISOString(),
      techStack: req.body.techStack || [lead.serviceInterest],
      summary: lead.quotationDetails || lead.details,
    });

    const updatedLead = await store.updateById('leads', lead._id, {
      status: 'Converted',
      workflowStage: 'Deal Finalized',
      convertedProjectId: project._id,
      assignedPmId: req.user._id,
    });

    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: `Finalized Deal & Sent Project to ${handoffToRole === 'owner' ? 'Founder' : 'Co-Founder'}`,
      entityType: 'project',
      entityTitle: project.title,
      details: `Budget: $${Number(project.budget).toLocaleString()}`,
    });

    res.json({ lead: updatedLead, project });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/:id', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    const removed = await store.deleteById('leads', req.params.id);
    if (!removed) return res.status(404).json({ message: 'Lead not found' });
    res.json({ message: 'Lead deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
