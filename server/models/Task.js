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
    milestoneAmount: { type: Number, default: 0 },
    isMilestone: { type: Boolean, default: true },
    branchOrDeliverable: { type: String, default: '' },
    dueDate: { type: String, default: '' },
    comments: [commentSchema],
  },
  { timestamps: true }
);

export default mongoose.model('Task', taskSchema);
