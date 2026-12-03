import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['super_admin', 'farm_owner', 'farmer'], default: 'farmer', index: true },
  status: { type: String, enum: ['active', 'suspended'], default: 'active', index: true },
  profile: {
    pictureUrl: { type: String, default: '' }, farmName: { type: String, trim: true, maxlength: 120, default: '' },
    district: { type: String, trim: true, maxlength: 100, default: '' }, state: { type: String, trim: true, maxlength: 100, default: '' },
    farmingType: { type: String, enum: ['', 'open', 'ec', 'both'], default: '' }, experienceYears: { type: Number, min: 0, max: 100 },
    farmCapacity: { type: Number, min: 0 }
  },
  followingCount: { type: Number, min: 0, default: 0 }
}, { timestamps: true });

userSchema.index({ email: 1 }, { unique: true });
export default mongoose.model('User', userSchema);
