import mongoose from 'mongoose';

const gallerySchema = new mongoose.Schema({
  url: { type: String, required: true, maxlength: 500 },
  posterUrl: { type: String, maxlength: 500, default: '' },
  publicId: { type: String, default: '' },
  storage: { type: String, enum: ['cloudinary', 'database', 'static'], required: true },
  mediaType: { type: String, enum: ['image', 'video'], default: 'image' },
  width: Number,
  height: Number,
  caption: { type: String, trim: true, maxlength: 200, default: '' },
  category: { type: String, trim: true, maxlength: 40, default: 'Portraits' },
  order: { type: Number, default: 0 },
  featured: { type: Boolean, default: false },
  published: { type: Boolean, default: false },
}, { timestamps: true });

gallerySchema.index({ published: 1, order: 1, _id: 1 });
gallerySchema.index({ published: 1, category: 1, order: 1 });

export const Gallery = mongoose.model('Gallery', gallerySchema);
