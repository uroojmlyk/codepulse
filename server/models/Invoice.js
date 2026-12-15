import mongoose from 'mongoose';

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, required: true },
    projectId: { type: String, required: true },
    projectTitle: { type: String, required: true },
    taskId: { type: String, default: '' },
    milestoneTitle: { type: String, default: '' },
    clientName: { type: String, required: true },
    clientEmail: { type: String, default: '' },
    amount: { type: Number, required: true },
    commitmentNote: { type: String, default: '' },
    triggerType: {
      type: String,
      enum: ['Milestone Completed', 'Project Completed', 'Manual'],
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
    paidAt: { type: String, default: '' },
    dueDate: { type: String, default: '' },
    bankSnapshot: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('Invoice', invoiceSchema);
