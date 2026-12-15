import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    actorName: { type: String, required: true },
    actorRole: { type: String, required: true },
    action: { type: String, required: true },
    entityType: { type: String, default: 'system' },
    entityTitle: { type: String, default: '' },
    details: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Activity', activitySchema);
