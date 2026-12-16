import mongoose from 'mongoose';

const invoiceSchema = new mongoose.Schema(
  {
    invoiceCategory: {
      type: String,
      enum: ['client', 'payout'],
      default: 'client',
    },
    invoiceNumber: { type: String, required: true },
    projectId: { type: String, default: '' },
    projectTitle: { type: String, required: true },
    taskId: { type: String, default: '' },
    milestoneTitle: { type: String, default: '' },
    clientName: { type: String, default: '' },
    clientEmail: { type: String, default: '' },
    recipientId: { type: String, default: '' },
    recipientName: { type: String, default: '' },
    recipientRole: { type: String, default: '' },
    recipientEmail: { type: String, default: '' },
    senderName: { type: String, default: '' },
    senderRole: { type: String, default: '' },
    amount: { type: Number, required: true },
    devShare: { type: Number, default: 0 },
    pmShare: { type: Number, default: 0 },
    ownerRevenue: { type: Number, default: 0 },
    assignedDevId: { type: String, default: '' },
    assignedDevName: { type: String, default: '' },
    assignedPmId: { type: String, default: '' },
    assignedPmName: { type: String, default: '' },
    devPayoutSent: { type: Boolean, default: false },
    pmPayoutSent: { type: Boolean, default: false },
    sourceInvoiceId: { type: String, default: '' },
    commitmentNote: { type: String, default: '' },
    triggerType: {
      type: String,
      enum: ['Milestone Completed', 'Project Completed', 'Payment Request', 'Manual', 'Developer Payout', 'PM Payout'],
      default: 'Milestone Completed',
    },
    status: {
      type: String,
      enum: ['Unpaid', 'Payment Submitted', 'Paid'],
      default: 'Unpaid',
    },
    paymentMethod: { type: String, default: '' },
    paymentReference: { type: String, default: '' },
    paymentProofNote: { type: String, default: '' },
    slipData: { type: String, default: '' },
    slipFileName: { type: String, default: '' },
    paidAt: { type: String, default: '' },
    dueDate: { type: String, default: '' },
    bankSnapshot: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('Invoice', invoiceSchema);
