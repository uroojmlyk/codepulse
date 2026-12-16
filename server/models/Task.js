import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema(
  {
    authorName: String,
    authorRole: String,
    text: String,
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: '' },
    projectId: { type: String, required: true },
    assigneeId: { type: String, default: '' },
    createdById: { type: String, default: '' },
    status: {
      type: String,
      enum: ['To Do', 'In Progress', 'Code Review', 'Done'],
      default: 'To Do',
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Urgent'],
      default: 'Medium',
    },
    estimatedHours: { type: Number, default: 8 },
    loggedHours: { type: Number, default: 0 },
    milestoneOrder: { type: Number, default: 1 },
    durationDays: { type: Number, default: 7 },
    startedAt: { type: String, default: '' },
    timingStatus: {
      type: String,
      enum: ['Waiting', 'Active', 'Completed & Paid'],
      default: 'Waiting',
    },
    milestoneAmount: { type: Number, default: 0 },
    devMilestoneAmount: { type: Number, default: 0 },
    pmMilestoneAmount: { type: Number, default: 0 },
    clientApprovalStatus: {
      type: String,
      enum: ['Pending', 'Sent to Client', 'Approved & Paid'],
      default: 'Pending',
    },
    clientApprovedAt: { type: String, default: '' },
    isMilestone: { type: Boolean, default: true },
    branchOrDeliverable: { type: String, default: '' },
    dueDate: { type: String, default: '' },
    comments: [commentSchema],
  },
  { timestamps: true }
);

export default mongoose.model('Task', taskSchema);
