import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    clientName: { type: String, required: true },
    clientEmail: { type: String, default: '' },
    serviceCategory: { type: String, required: true },
    status: {
      type: String,
      enum: ['Discovery', 'Deal Finalized', 'In Progress', 'Review', 'Completed', 'On Hold', 'Cancelled'],
      default: 'Discovery',
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical', 'Urgent'],
      default: 'Medium',
    },
    budget: { type: Number, default: 5000 },
    developerBudget: { type: Number, default: 0 },
    pmBudget: { type: Number, default: 0 },
    paidAmount: { type: Number, default: 0 },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    deadline: { type: String, default: '' },
    pmId: { type: String, default: '' },
    assignedDevs: [{ type: String }],
    dealFinalized: { type: Boolean, default: false },
    handoffToRole: { type: String, enum: ['', 'cofounder', 'owner'], default: '' },
    handoffStatus: {
      type: String,
      enum: ['Intake', 'Submitted to Co-Founder', 'Submitted to Founder', 'Assigned to Developers'],
      default: 'Intake',
    },
    handedOffByName: { type: String, default: '' },
    handedOffAt: { type: String, default: '' },
    techStack: [{ type: String }],
    repoUrl: { type: String, default: '' },
    summary: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Project', projectSchema);
