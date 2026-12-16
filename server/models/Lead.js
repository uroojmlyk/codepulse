import mongoose from 'mongoose';

const leadSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    company: { type: String, default: '' },
    serviceInterest: { type: String, required: true },
    budgetRange: { type: String, default: '$5k - $15k' },
    timeline: { type: String, default: '1-2 Months' },
    details: { type: String, required: true },
    status: {
      type: String,
      enum: ['New', 'Qualified', 'Proposal Sent', 'Converted', 'Archived'],
      default: 'New',
    },
    workflowStage: {
      type: String,
      enum: [
        'PM Review',
        'Pending Founder Quote',
        'Quote Ready for PM',
        'Sent to Client',
        'Deal Finalized',
      ],
      default: 'PM Review',
    },
    pmReviewNotes: { type: String, default: '' },
    reviewedByPmName: { type: String, default: '' },
    quotedBudget: { type: Number, default: 0 },
    quotedDays: { type: Number, default: 30 },
    quotedTimeline: { type: String, default: '' },
    quotationDetails: { type: String, default: '' },
    proposedMilestones: [
      {
        order: { type: Number, default: 1 },
        title: { type: String, default: '' },
        description: { type: String, default: '' },
        clientAmount: { type: Number, default: 0 },
        durationDays: { type: Number, default: 7 },
        timeline: { type: String, default: '' },
      },
    ],
    quotedByFounderName: { type: String, default: '' },
    quotedAt: { type: String, default: '' },
    sentToClientAt: { type: String, default: '' },
    sentToClientByName: { type: String, default: '' },
    assignedPmId: { type: String, default: '' },
    convertedProjectId: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Lead', leadSchema);
