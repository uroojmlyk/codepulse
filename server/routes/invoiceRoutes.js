import express from 'express';
import { store, logActivity } from '../config/store.js';
import { protect, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

// Public: Get official Studio Bank Details for website payments
router.get('/bank-details', async (req, res) => {
  try {
    const banks = await store.find('banksettings');
    res.json(banks[0] || null);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Owner / Co-Founder: Update official Studio Bank Details
router.put('/bank-details', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    const banks = await store.find('banksettings');
    let saved;
    if (banks[0]) {
      saved = await store.updateById('banksettings', banks[0]._id, req.body);
    } else {
      saved = await store.create('banksettings', { key: 'primary', ...req.body });
    }
    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Updated Studio Bank Details',
      entityType: 'bank',
      entityTitle: saved.bankName,
    });
    res.json(saved);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Public Client & Team Portal: Lookup invoices or payment slips by email or invoice #
// Client-facing invoices NEVER expose internal Dev/PM shares or profit margins.
router.get('/lookup', async (req, res) => {
  try {
    const q = String(req.query.email || '').trim().toLowerCase();
    if (!q) return res.json([]);
    const invoices = await store.find('invoices', {}, '-createdAt');
    const matched = invoices
      .filter(
        (inv) =>
          inv.clientEmail?.toLowerCase() === q ||
          inv.recipientEmail?.toLowerCase() === q ||
          inv.invoiceNumber?.toLowerCase() === q
      )
      .map((inv) => {
        if (inv.invoiceCategory === 'payout') return inv;
        const {
          devShare,
          pmShare,
          ownerRevenue,
          assignedDevId,
          assignedDevName,
          assignedPmId,
          assignedPmName,
          devPayoutSent,
          pmPayoutSent,
          ...clientSafe
        } = inv;
        return clientSafe;
      });
    res.json(matched);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Public Client Website Payment Submission on an existing Invoice (with optional Slip image/file)
router.post('/:id/submit-payment', async (req, res) => {
  try {
    const inv = await store.findById('invoices', req.params.id);
    if (!inv) return res.status(404).json({ message: 'Invoice not found' });

    const {
      paymentMethod = 'Bank Transfer',
      paymentReference,
      paymentProofNote = '',
      slipData = '',
      slipFileName = '',
    } = req.body;
    if (!paymentReference?.trim()) {
      return res.status(400).json({ message: 'Transaction / Payment reference ID is required' });
    }

    const updated = await store.updateById('invoices', req.params.id, {
      status: 'Payment Submitted',
      paymentMethod,
      paymentReference: paymentReference.trim(),
      paymentProofNote: paymentProofNote.trim(),
      slipData: slipData || inv.slipData || '',
      slipFileName: slipFileName || inv.slipFileName || '',
      paidAt: new Date().toISOString(),
    });

    await logActivity({
      actorName: inv.clientName || inv.clientEmail || 'Client',
      actorRole: 'client',
      action: slipData ? 'Submitted Payment & Slip' : 'Submitted Bank Payment Receipt',
      entityType: 'invoice',
      entityTitle: `${inv.invoiceNumber} • $${Number(inv.amount).toLocaleString()}`,
      details: `Ref: ${paymentReference.trim()}`,
    });

    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Public Direct Website Payment (e.g. Deposit / Retainer / Quotation Payment + Slip upload)
router.post('/direct-payment', async (req, res) => {
  try {
    const {
      clientName,
      clientEmail,
      projectTitle,
      amount,
      paymentMethod = 'Bank Transfer',
      paymentReference,
      paymentProofNote = '',
      slipData = '',
      slipFileName = '',
    } = req.body;

    if (!clientName?.trim() || !clientEmail?.trim() || !amount || !paymentReference?.trim()) {
      return res.status(400).json({
        message: 'Name, email, amount, and bank transaction reference are required',
      });
    }

    const banks = await store.find('banksettings');
    const year = new Date().getFullYear();
    const code = Math.floor(1000 + Math.random() * 9000);

    const created = await store.create('invoices', {
      invoiceCategory: 'client',
      invoiceNumber: `CP-${year}-${code}`,
      projectId: 'direct',
      projectTitle: (projectTitle || 'Studio Project Payment').trim(),
      taskId: '',
      milestoneTitle: 'Website Direct Payment',
      clientName: clientName.trim(),
      clientEmail: clientEmail.trim().toLowerCase(),
      recipientId: '',
      recipientName: clientName.trim(),
      recipientRole: 'client',
      recipientEmail: clientEmail.trim().toLowerCase(),
      senderName: clientName.trim(),
      senderRole: 'client',
      amount: Number(amount),
      commitmentNote: 'Client-submitted website payment & receipt slip',
      triggerType: 'Manual',
      status: 'Payment Submitted',
      paymentMethod,
      paymentReference: paymentReference.trim(),
      paymentProofNote: paymentProofNote.trim(),
      slipData: slipData || '',
      slipFileName: slipFileName || '',
      paidAt: new Date().toISOString(),
      dueDate: new Date().toISOString().slice(0, 10),
      bankSnapshot: banks[0] || null,
    });

    await logActivity({
      actorName: clientName.trim(),
      actorRole: 'client',
      action: slipData ? 'Submitted Website Payment & Slip' : 'Submitted Website Bank Payment',
      entityType: 'invoice',
      entityTitle: `${created.invoiceNumber} • $${Number(created.amount).toLocaleString()}`,
      details: `Ref: ${created.paymentReference}`,
    });

    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Internal: Get payout slips addressed to the signed-in user (Developer / Project Manager)
router.get('/my-slips', protect, async (req, res) => {
  try {
    const invoices = await store.find('invoices', {}, '-createdAt');
    const myEmail = req.user.email?.toLowerCase();
    const mine = invoices.filter(
      (inv) =>
        inv.invoiceCategory === 'payout' &&
        (inv.recipientId === req.user._id || (myEmail && inv.recipientEmail?.toLowerCase() === myEmail))
    );
    res.json(mine);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PM / Owner / Co-Founder: Send a Milestone or Upfront Payment Request directly to a Client
router.post('/request-client-payment', protect, authorizeRoles('pm', 'owner', 'cofounder'), async (req, res) => {
  try {
    const {
      projectId = '',
      projectTitle = '',
      taskId = '',
      milestoneTitle = '',
      clientName = '',
      clientEmail = '',
      amount,
      devShare = 0,
      pmShare = 0,
      commitmentNote = '',
      dueDate = '',
    } = req.body;

    const numAmount = Number(amount) || 0;
    if (numAmount <= 0) {
      return res.status(400).json({ message: 'Payment request amount must be greater than 0' });
    }

    const project = projectId ? await store.findById('projects', projectId) : null;
    const task = taskId ? await store.findById('tasks', taskId) : null;

    const resolvedName = (clientName || project?.clientName || '').trim();
    const resolvedEmail = (clientEmail || project?.clientEmail || '').trim().toLowerCase();
    if (!resolvedName || !resolvedEmail) {
      return res.status(400).json({ message: 'Client name and email are required to send payment request' });
    }

    const finalDevShare = Number(devShare) || Number(task?.devMilestoneAmount) || 0;
    const finalPmShare = Number(pmShare) || Number(task?.pmMilestoneAmount) || 0;
    const ownerRevenue = Math.max(numAmount - finalDevShare - finalPmShare, 0);

    const firstDevId = task?.assigneeId || (project?.assignedDevs || [])[0] || '';
    const [devUser, pmUser, banks] = await Promise.all([
      firstDevId ? store.findById('users', firstDevId) : null,
      project?.pmId ? store.findById('users', project.pmId) : null,
      store.find('banksettings'),
    ]);

    const year = new Date().getFullYear();
    const code = Math.floor(1000 + Math.random() * 9000);

    const created = await store.create('invoices', {
      invoiceCategory: 'client',
      invoiceNumber: `REQ-${year}-${code}`,
      projectId: project?._id || projectId || 'direct',
      projectTitle: (project?.title || projectTitle || 'CodePulseAgency Project').trim(),
      taskId: task?._id || taskId || '',
      milestoneTitle: (milestoneTitle || task?.title || 'Agreed Milestone Payment').trim(),
      clientName: resolvedName,
      clientEmail: resolvedEmail,
      recipientId: '',
      recipientName: resolvedName,
      recipientRole: 'client',
      recipientEmail: resolvedEmail,
      senderName: req.user.name,
      senderRole: req.user.role,
      amount: numAmount,
      devShare: finalDevShare,
      pmShare: finalPmShare,
      ownerRevenue,
      assignedDevId: devUser?._id || firstDevId,
      assignedDevName: devUser?.name || '',
      assignedPmId: pmUser?._id || project?.pmId || '',
      assignedPmName: pmUser?.name || '',
      devPayoutSent: false,
      pmPayoutSent: false,
      commitmentNote:
        commitmentNote.trim() ||
        `Payment request sent by ${req.user.name} (${req.user.role.toUpperCase()}). Pay via Client Portal & attach payment slip.`,
      triggerType: 'Payment Request',
      status: 'Unpaid',
      paymentMethod: '',
      paymentReference: '',
      paymentProofNote: '',
      slipData: '',
      slipFileName: '',
      paidAt: '',
      dueDate: dueDate || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      bankSnapshot: banks[0] || null,
    });

    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Sent Client Payment Request',
      entityType: 'invoice',
      entityTitle: `${created.invoiceNumber} • ${created.clientName} • $${numAmount.toLocaleString()}`,
      details: `${created.projectTitle} — ${created.milestoneTitle}`,
    });

    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Owner / Co-Founder: Send Payout Payment & Slip to a Specific Developer or Project Manager
router.post('/payout', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    const {
      recipientId,
      projectId = '',
      projectTitle = '',
      taskId = '',
      milestoneTitle = '',
      sourceInvoiceId = '',
      amount,
      paymentMethod = 'Bank Transfer',
      paymentReference = '',
      paymentProofNote = '',
      slipData = '',
      slipFileName = '',
    } = req.body;

    if (!recipientId || !amount || Number(amount) <= 0) {
      return res.status(400).json({ message: 'Recipient and payout amount are required' });
    }

    const recipient = await store.findById('users', recipientId);
    if (!recipient) {
      return res.status(404).json({ message: 'Selected Developer or Project Manager not found' });
    }

    const project = projectId ? await store.findById('projects', projectId) : null;
    const year = new Date().getFullYear();
    const code = Math.floor(1000 + Math.random() * 9000);
    const isPm = recipient.role === 'pm';

    const created = await store.create('invoices', {
      invoiceCategory: 'payout',
      invoiceNumber: `${isPm ? 'PM' : 'DEV'}-${year}-${code}`,
      projectId: project?._id || projectId || 'general',
      projectTitle: project?.title || projectTitle || `${isPm ? 'PM' : 'Developer'} Payout`,
      taskId,
      milestoneTitle: milestoneTitle || (isPm ? 'PM Management Payout' : 'Developer Milestone Payout'),
      sourceInvoiceId,
      clientName: recipient.name,
      clientEmail: recipient.email || '',
      recipientId: recipient._id,
      recipientName: recipient.name,
      recipientRole: recipient.role,
      recipientEmail: recipient.email || '',
      senderName: req.user.name,
      senderRole: req.user.role,
      amount: Number(amount),
      commitmentNote: `${req.user.role === 'owner' ? 'Owner / Founder' : 'Co-Founder'} payout to ${recipient.name} (${isPm ? 'Project Manager' : 'Developer'})`,
      triggerType: isPm ? 'PM Payout' : 'Developer Payout',
      status: 'Paid',
      paymentMethod,
      paymentReference: paymentReference.trim() || `SLIP-${code}`,
      paymentProofNote: paymentProofNote.trim(),
      slipData: slipData || '',
      slipFileName: slipFileName || '',
      paidAt: new Date().toISOString(),
      dueDate: new Date().toISOString().slice(0, 10),
      bankSnapshot: null,
    });

    // Mark parent client invoice as having distributed this share
    if (sourceInvoiceId) {
      await store.updateById('invoices', sourceInvoiceId, isPm ? { pmPayoutSent: true } : { devPayoutSent: true });
    }

    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: `Sent ${isPm ? 'PM' : 'Developer'} Payment & Slip`,
      entityType: 'invoice',
      entityTitle: `${created.invoiceNumber} • ${recipient.name} • $${Number(created.amount).toLocaleString()}`,
      details: created.slipFileName ? `Slip: ${created.slipFileName}` : `Ref: ${created.paymentReference}`,
    });

    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Internal: List invoices (Executives see all; PM sees client invoices + own PM payout slips)
router.get('/', protect, authorizeRoles('pm', 'owner', 'cofounder'), async (req, res) => {
  try {
    const invoices = await store.find('invoices', {}, '-createdAt');
    if (req.user.role === 'pm') {
      return res.json(
        invoices.filter(
          (inv) =>
            inv.invoiceCategory !== 'payout' ||
            inv.recipientId === req.user._id ||
            (req.user.email && inv.recipientEmail?.toLowerCase() === req.user.email.toLowerCase())
        )
      );
    }
    res.json(invoices);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Internal: Verify payment and update project collected amount (only for client invoices)
router.patch('/:id/verify', protect, authorizeRoles('owner', 'cofounder', 'pm'), async (req, res) => {
  try {
    const inv = await store.findById('invoices', req.params.id);
    if (!inv) return res.status(404).json({ message: 'Invoice not found' });

    const nextStatus = req.body.status === 'Unpaid' ? 'Unpaid' : 'Paid';
    const updated = await store.updateById('invoices', req.params.id, {
      status: nextStatus,
      paidAt: nextStatus === 'Paid' ? inv.paidAt || new Date().toISOString() : '',
    });

    if (
      inv.invoiceCategory !== 'payout' &&
      nextStatus === 'Paid' &&
      inv.status !== 'Paid' &&
      inv.projectId &&
      inv.projectId !== 'direct'
    ) {
      const proj = await store.findById('projects', inv.projectId);
      if (proj) {
        const nextPaid = (Number(proj.paidAmount) || 0) + (Number(inv.amount) || 0);
        await store.updateById('projects', proj._id, { paidAmount: nextPaid });
      }
    }

    // Unlock next sequential milestone AND automatically start its timing when this milestone's client payment clears
    let unlockedNextMilestone = null;
    if (inv.invoiceCategory !== 'payout' && nextStatus === 'Paid' && inv.taskId) {
      const now = new Date();
      await store.updateById('tasks', inv.taskId, {
        clientApprovalStatus: 'Approved & Paid',
        clientApprovedAt: now.toISOString(),
        timingStatus: 'Completed & Paid',
      });

      const projTasks = (await store.find('tasks', { projectId: inv.projectId }, 'createdAt')).sort(
        (a, b) =>
          (Number(a.milestoneOrder) || 999) - (Number(b.milestoneOrder) || 999) ||
          new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
      );
      const curIdx = projTasks.findIndex((t) => t._id === inv.taskId);
      if (curIdx >= 0 && curIdx + 1 < projTasks.length) {
        const nextTask = projTasks[curIdx + 1];
        const nextDays = Math.max(Number(nextTask.durationDays) || 7, 1);
        const nextDue = new Date(now.getTime() + nextDays * 86400000).toISOString().slice(0, 10);
        unlockedNextMilestone = await store.updateById('tasks', nextTask._id, {
          startedAt: nextTask.startedAt || now.toISOString(),
          dueDate: nextTask.dueDate || nextDue,
          timingStatus: 'Active',
        });
      }
    }

    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action:
        nextStatus === 'Paid'
          ? unlockedNextMilestone
            ? `Milestone Paid → Started "${unlockedNextMilestone.title}" Timer (${unlockedNextMilestone.durationDays || 7}d, Due ${unlockedNextMilestone.dueDate})`
            : inv.taskId
              ? 'Verified Client Milestone Payment → Completed & Paid'
              : 'Verified Invoice Payment'
          : 'Reopened Invoice',
      entityType: 'invoice',
      entityTitle: `${updated.invoiceNumber} • $${Number(updated.amount).toLocaleString()}`,
    });

    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Owner / Co-Founder: Edit any invoice information
router.patch('/:id', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    const inv = await store.findById('invoices', req.params.id);
    if (!inv) return res.status(404).json({ message: 'Invoice not found' });
    const patch = { ...req.body };
    if (patch.amount !== undefined) patch.amount = Number(patch.amount) || 0;
    const updated = await store.updateById('invoices', req.params.id, patch);
    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Updated Invoice Details',
      entityType: 'invoice',
      entityTitle: `${updated.invoiceNumber} • $${Number(updated.amount || 0).toLocaleString()}`,
    });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Owner / Co-Founder: Delete an invoice
router.delete('/:id', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    const removed = await store.deleteById('invoices', req.params.id);
    if (!removed) return res.status(404).json({ message: 'Invoice not found' });
    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Deleted Invoice',
      entityType: 'invoice',
      entityTitle: removed.invoiceNumber,
    });
    res.json({ message: 'Invoice deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
