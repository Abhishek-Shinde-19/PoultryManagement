import mongoose from 'mongoose';
const schema = new mongoose.Schema({ post: { type: mongoose.Schema.Types.ObjectId, ref: 'FarmerPost', required: true, index: true }, reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, reason: { type: String, enum: ['spam', 'misinformation', 'abuse', 'unsafe_advice', 'other'], required: true }, details: { type: String, trim: true, maxlength: 1000, default: '' }, status: { type: String, enum: ['pending', 'reviewed', 'dismissed'], default: 'pending', index: true } }, { timestamps: true });
schema.index({ post: 1, reporter: 1 }, { unique: true });
export default mongoose.model('Report', schema);
