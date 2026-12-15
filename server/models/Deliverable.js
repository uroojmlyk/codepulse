import mongoose from 'mongoose';

const deliverableSchema = new mongoose.Schema(
  {
    projectId: { type: String, required: true },
    projectTitle: { type: String, required: true },
    taskId: { type: String, default: '' },
    milestoneTitle: { type: String, default: '' },
    clientName: { type: String, default: '' },
    clientEmail: { type: String, default: '' },
    submittedById: { type: String, required: true },
    submittedByName: { type: String, required: true },
    fileName: { type: String, required: true },
    fileUrl: { type: String, default: '' },
    fileData: { type: String, default: '' },
    releaseNotes: { type: String, default: '' },
    stage: {
      type: String,
      enum: [
        'Pending Executive Review',
        'Revision Requested',
        'Approved for PM',
        'Sent to Client',
      ],
      default: 'Pending Executive Review',
    },
    reviewedByName: { type: String, default: '' },
    reviewedByRole: { type: String, default: '' },
    reviewNotes: { type: String, default: '' },
    reviewedAt: { type: String, default: '' },
    sentToClientByName: { type: String, default: '' },
    sentToClientAt: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Deliverable', deliverableSchema);
