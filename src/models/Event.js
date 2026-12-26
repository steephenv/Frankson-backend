import mongoose from 'mongoose';

const { Schema } = mongoose;
export const EVENT_TYPES = ['betrothal', 'wedding'];

const detailsSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 600, default: '' },
  startsAt: { type: Date, required: true },
  endsAt: { type: Date, required: true },
  venueName: { type: String, required: true, trim: true, maxlength: 160 },
  address: { type: String, required: true, trim: true, maxlength: 300 },
  coordinates: {
    lat: { type: Number, min: -90, max: 90, required: true },
    lng: { type: Number, min: -180, max: 180, required: true },
  },
  coverImage: { type: String, trim: true, maxlength: 500, default: '' },
  directionsUrl: { type: String, trim: true, maxlength: 500, default: '' },
  published: { type: Boolean, default: true },
}, { _id: false });

const eventSchema = new Schema({
  type: { type: String, enum: EVENT_TYPES, required: true, unique: true, immutable: true },
  live: { type: detailsSchema, required: true },
  draft: { type: detailsSchema, default: null },
}, { timestamps: true, optimisticConcurrency: true });

export const Event = mongoose.model('Event', eventSchema);
