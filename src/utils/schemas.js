import { z } from 'zod';
import { EVENT_TYPES } from '../models/Event.js';
import { WISH_STATUSES } from '../models/Wish.js';

const text = (max) => z.string().trim().max(max);
const required = (max, message) => z.string({ error: message }).trim().min(1, message).max(max);
const flag = z.preprocess((v) => (v === 'true' ? true : v === 'false' ? false : v), z.boolean());

const MEDIA = /^(https:\/\/[^\s"'<>]+|http:\/\/localhost(:\d+)?\/[^\s"'<>]+|assets\/[\w./-]+)$/;
const mediaUrl = text(500).refine((v) => v === '' || (MEDIA.test(v) && !v.includes('..')), 'Use an uploaded file or an https:// address');
const link = text(500).refine((v) => v === '' || /^https:\/\/[^\s"'<>]+$/.test(v), 'Use an address starting with https://');

const timezone = z.string().refine((zone) => {
  try { return Boolean(new Intl.DateTimeFormat('en', { timeZone: zone })); } catch { return false; }
}, 'Choose a valid timezone');

const paging = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
};

export const idParams = z.object({ id: z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid id') });

export const loginBody = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address')),
  password: z.string().min(1, 'Enter your password').max(200),
});

// ---- wishes
export const publicWishQuery = z.object({ ...paging, featured: flag.optional() });
export const createWishBody = z.object({
  name: required(80, 'Please tell us your name'),
  relationship: required(80, 'Please tell us how you know the couple'),
  message: required(1000, 'Please write a few words'),
  website: z.string().max(200).optional(), // honeypot: people never see this field
});
export const adminWishQuery = z.object({ ...paging, status: z.enum([...WISH_STATUSES, 'all']).default('all') });
export const updateWishBody = z.object({
  status: z.enum(WISH_STATUSES).optional(), featured: z.boolean().optional(),
}).strict();

// ---- gallery
export const galleryQuery = z.object({ ...paging, category: text(40).optional() });
const dimension = z.coerce.number().int().min(1).max(20_000).optional();
export const createGalleryBody = z.object({
  caption: text(200).default(''),
  category: text(40).default('').transform((v) => v || 'Portraits'),
  featured: flag.default(false),
  published: flag.default(false),
  width: dimension,
  height: dimension,
});
export const updateGalleryBody = z.object({
  caption: text(200), category: required(40, 'Enter a category'), featured: z.boolean(), published: z.boolean(), posterUrl: mediaUrl,
}).partial().strict();
export const reorderBody = z.object({ ids: z.array(z.string().regex(/^[0-9a-f]{24}$/i)).min(1).max(1000) });

// ---- drafts: { action, changes }
const draftBody = (changes) => z.object({
  action: z.enum(['save', 'publish', 'discard']).default('save'),
  changes: changes.optional(),
}).strict();

export const updateEventBody = draftBody(z.object({
  title: required(120, 'Enter a title'),
  description: text(600),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  venueName: required(160, 'Enter the venue name'),
  address: required(300, 'Enter the address'),
  coordinates: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }),
  coverImage: mediaUrl,
  directionsUrl: link,
  published: z.boolean(),
}).partial().strict().refine(
  (v) => !v.startsAt || !v.endsAt || v.endsAt > v.startsAt, { path: ['endsAt'], message: 'The end must be after the start' },
));

export const updateSettingsBody = draftBody(z.object({
  couple: z.object({ partnerOne: required(60, 'Enter a name'), partnerTwo: required(60, 'Enter a name') }),
  weddingDate: z.coerce.date(),
  timezone,
  theme: z.object({
    accent: z.string().regex(/^#[0-9a-f]{6}$/i, 'Use a colour such as #B99B77'), particles: z.boolean(), grain: z.boolean(),
  }),
  content: z.object({
    hero: z.object({ overline: text(80), location: text(120), image: mediaUrl, video: mediaUrl }),
    invitation: z.object({ text: text(600), signature: text(160), image: mediaUrl }),
    story: z.object({
      heading: text(120),
      chapters: z.array(z.object({
        title: text(120), date: text(60), text: text(1200), image: mediaUrl, alt: text(200),
      })).max(12),
    }),
    countdown: z.object({ heading: text(160), afterHeading: text(160), afterMessage: text(400), image: mediaUrl }),
    closing: z.object({ heading: text(160), message: text(800), image: mediaUrl }),
  }),
  music: z.object({ enabled: z.boolean(), url: mediaUrl, title: text(120), credit: text(200) }),
  publication: z.object({
    sitePublished: z.boolean(), guestbookOpen: z.boolean(), sampleContent: z.boolean(),
  }),
}).partial().strict());
