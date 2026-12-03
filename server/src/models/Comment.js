import mongoose from 'mongoose';
const schema = new mongoose.Schema({ post: { type: mongoose.Schema.Types.ObjectId, ref: 'FarmerPost', required: true, index: true }, author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, content: { type: String, required: true, trim: true, maxlength: 2000 } }, { timestamps: true });
schema.index({ post: 1, createdAt: 1 });
export default mongoose.model('Comment', schema);
