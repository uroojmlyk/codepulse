import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    phone: { type: String, default: '', trim: true },
    password: { type: String, required: true, minlength: 4 },
    role: {
      type: String,
      enum: ['developer', 'pm', 'cofounder', 'owner'],
      default: 'developer',
      required: true,
    },
    title: { type: String, default: 'Software Engineer' },
    specialty: { type: String, default: 'Full Stack' },
    avatarColor: { type: String, default: '#facc15' },
    photoUrl: { type: String, default: '' },
    hourlyRate: { type: Number, default: 65 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.model('User', userSchema);
