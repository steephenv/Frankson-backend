import mongoose from 'mongoose';

const { Schema } = mongoose;
const text = (maxlength, fallback = '') => ({ type: String, trim: true, maxlength, default: fallback });

const storySchema = new Schema({
  title: text(120), date: text(60), text: text(1200), image: text(500), alt: text(200),
}, { _id: false });

/** Everything a visitor sees except events, gallery and wishes. Stored twice: live and draft. */
const siteSchema = new Schema({
  couple: {
    partnerOne: { ...text(60), required: true },
    partnerTwo: { ...text(60), required: true },
  },
  weddingDate: { type: Date, required: true },
  timezone: { type: String, required: true },
  theme: {
    accent: { type: String, match: /^#[0-9a-fA-F]{6}$/, default: '#B99B77' },
    particles: { type: Boolean, default: true },
    grain: { type: Boolean, default: true },
  },
  content: {
    hero: { overline: text(80), location: text(120), image: text(500), video: text(500) },
    invitation: { text: text(600), signature: text(160), image: text(500) },
    story: { heading: text(120), chapters: { type: [storySchema], default: [] } },
    countdown: { heading: text(160), afterHeading: text(160), afterMessage: text(400), image: text(500) },
    closing: { heading: text(160), message: text(800), image: text(500) },
  },
  music: {
    enabled: { type: Boolean, default: false },
    url: text(500), title: text(120), credit: text(200),
  },
  publication: {
    sitePublished: { type: Boolean, default: true },
    guestbookOpen: { type: Boolean, default: true },
    sampleContent: { type: Boolean, default: false },
  },
}, { _id: false });

const weddingSchema = new Schema({
  key: { type: String, default: 'main', unique: true, immutable: true },
  live: { type: siteSchema, required: true },
  draft: { type: siteSchema, default: null },
  publishedAt: { type: Date, default: Date.now },
}, { timestamps: true, optimisticConcurrency: true });

export const Wedding = mongoose.model('Wedding', weddingSchema);
