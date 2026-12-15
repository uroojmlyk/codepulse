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

// Public Client Portal: Lookup invoices by client email or invoice number
router.get('/lookup', async (req, res) => {
  try {
    const q = String(req.query.email || '').trim().toLowerCase();
    if (!q) return res.json([]);
    const invoices = await store.find('invoices', {}, '-createdAt');
    const matched = invoices.filter(
      (inv) =>
        inv.clientEmail?.toLowerCase() === q ||
        inv.invoiceNumber?.toLowerCase() === q
    );
    res.json(matched);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Public Client Website Payment Submission on an existing Invoice
router.post('/:id/submit-payment', async (req, res) => {
  try {
    const inv = await store.findById('invoices', req.params.id);
    if (!inv) return res.status(404).json({ message: 'Invoice not found' });

    const { paymentMethod = 'Bank Transfer', paymentReference, paymentProofNote = '' } = req.body;
    if (!paymentReference?.trim()) {
      return res.status(400).json({ message: 'Transaction / Payment reference ID is required' });
    }

    const updated = await store.updateById('invoices', req.params.id, {
      status: 'Payment Submitted',
      paymentMethod,
      paymentReference: paymentReference.trim(),
      paymentProofNote: paymentProofNote.trim(),
      paidAt: new Date().toISOString(),
    });

    await logActivity({
      actorName: inv.clientName || inv.clientEmail || 'Client',
      actorRole: 'client',
      action: 'Submitted Bank Payment Receipt',
      entityType: 'invoice',
      entityTitle: `${inv.invoiceNumber} • $${Number(inv.amount).toLocaleString()}`,
      details: `Ref: ${paymentReference.trim()}`,
    });

    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Public Direct Website Payment (e.g. Deposit / Retainer / Quotation Payment)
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
      invoiceNumber: `CP-${year}-${code}`,
      projectId: 'direct',
      projectTitle: (projectTitle || 'Studio Project Payment').trim(),
      taskId: '',
      milestoneTitle: 'Website Direct Payment',
      clientName: clientName.trim(),
      clientEmail: clientEmail.trim().toLowerCase(),
      amount: Number(amount),
      commitmentNote: 'Client-submitted website bank transfer payment',
      triggerType: 'Manual',
      status: 'Payment Submitted',
      paymentMethod,
      paymentReference: paymentReference.trim(),
      paymentProofNote: paymentProofNote.trim(),
      paidAt: new Date().toISOString(),
      dueDate: new Date().toISOString().slice(0, 10),
      bankSnapshot: banks[0] || null,
    });

    await logActivity({
      actorName: clientName.trim(),
      actorRole: 'client',
      action: 'Submitted Website Bank Payment',
      entityType: 'invoice',
      entityTitle: `${created.invoiceNumber} • $${Number(created.amount).toLocaleString()}`,
      details: `Ref: ${created.paymentReference}`,
    });

    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Internal: List all invoices
router.get('/', protect, authorizeRoles('pm', 'owner', 'cofounder'), async (req, res) => {
  try {
    const invoices = await store.find('invoices', {}, '-createdAt');
    res.json(invoices);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Internal: Verify payment and update project collected amount
router.patch('/:id/verify', protect, authorizeRoles('owner', 'cofounder', 'pm'), async (req, res) => {
  try {
    const inv = await store.findById('invoices', req.params.id);
    if (!inv) return res.status(404).json({ message: 'Invoice not found' });

    const nextStatus = req.body.status === 'Unpaid' ? 'Unpaid' : 'Paid';
    const updated = await store.updateById('invoices', req.params.id, {
      status: nextStatus,
      paidAt: nextStatus === 'Paid' ? inv.paidAt || new Date().toISOString() : '',
    });

    if (nextStatus === 'Paid' && inv.status !== 'Paid' && inv.projectId && inv.projectId !== 'direct') {
      const proj = await store.findById('projects', inv.projectId);
      if (proj) {
        const nextPaid = (Number(proj.paidAmount) || 0) + (Number(inv.amount) || 0);
        await store.updateById('projects', proj._id, { paidAmount: nextPaid });
      }
    }

    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: nextStatus === 'Paid' ? 'Verified Invoice Payment' : 'Reopened Invoice',
      entityType: 'invoice',
      entityTitle: `${updated.invoiceNumber} • $${Number(updated.amount).toLocaleString()}`,
    });

    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

export default router;
