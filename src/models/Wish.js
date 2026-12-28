import mongoose from 'mongoose';

// New letters are approved on arrival. "pending" remains for holding one back.
export const WISH_STATUSES = ['pending', 'approved', 'rejected'];

const wishSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  relationship: { type: String, required: true, trim: true, maxlength: 80 },
  message: { type: String, required: true, trim: true, maxlength: 1000 },
  photo: {
    url: { type: String, default: '' },
    publicId: { type: String, default: '' },
    storage: { type: String, default: '' },
  },
  status: { type: String, enum: WISH_STATUSES, default: 'pending' },
  featured: { type: Boolean, default: false },
}, { timestamps: true });

wishSchema.index({ status: 1, featured: -1, createdAt: -1 });

export const Wish = mongoose.model('Wish', wishSchema);
