import mongoose from 'mongoose';

const portfolioSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    domain: { type: String, required: true, trim: true },
    metric: { type: String, default: 'Production Ready' },
    projectCost: { type: String, default: '' },
    image: { type: String, default: '/images/portfolio-ai.jpg' },
    summary: { type: String, required: true },
    stack: [{ type: String }],
    liveUrl: { type: String, default: '' },
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('Portfolio', portfolioSchema);
