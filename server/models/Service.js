import mongoose from 'mongoose';

const serviceSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    category: { type: String, required: true },
    tagline: { type: String, required: true },
    description: { type: String, required: true },
    deliverables: [{ type: String }],
    techStack: [{ type: String }],
    startingPrice: { type: Number, required: true },
    timeline: { type: String, default: '2-6 Weeks' },
    icon: { type: String, default: 'Cpu' },
    image: { type: String, default: '' },
    accentColor: { type: String, default: '#06b6d4' },
    featured: { type: Boolean, default: true },
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('Service', serviceSchema);
