import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  content: { type: String, required: true, trim: true, maxlength: 5000 },
  category: { type: String, enum: ['Open Poultry Farming', 'EC Poultry Farming', 'Feed Management', 'Bird Health', 'Farm Equipment', 'Farm Management', 'Business and Government Schemes'], required: true, index: true },
  imageUrl: { type: String, trim: true, maxlength: 1000, default: '' },
  moderationStatus: { type: String, enum: ['published', 'review', 'removed'], default: 'published', index: true },
  likesCount: { type: Number, min: 0, default: 0 }, commentsCount: { type: Number, min: 0, default: 0 }
}, { timestamps: true });
schema.index({ moderationStatus: 1, createdAt: -1 });
schema.index({ content: 'text' });
export default mongoose.model('FarmerPost', schema);
