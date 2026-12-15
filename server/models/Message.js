import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    senderId: { type: String, required: true },
    senderName: { type: String, required: true },
    senderRole: { type: String, required: true },
    recipientRole: {
      type: String,
      enum: ['developer', 'pm', 'cofounder', 'owner', 'both', 'all'],
      default: 'both',
    },
    recipientId: { type: String, default: '' },
    recipientName: { type: String, default: '' },
    projectId: { type: String, default: '' },
    projectTitle: { type: String, default: '' },
    type: {
      type: String,
      enum: ['Instruction', 'Progress Update', 'Milestone Ready', 'Blocker', 'Direct Message'],
      default: 'Instruction',
    },
    subject: { type: String, required: true },
    body: { type: String, required: true },
    status: {
      type: String,
      enum: ['Unread', 'Read', 'Acknowledged'],
      default: 'Unread',
    },
    replyText: { type: String, default: '' },
    repliedByName: { type: String, default: '' },
    repliedByRole: { type: String, default: '' },
    repliedAt: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Message', messageSchema);
