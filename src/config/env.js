import { z } from 'zod';

const optional = z.string().trim().optional().transform((v) => v || undefined);
const list = z.string().default('').transform((v) => v.split(',').map((s) => s.trim()).filter(Boolean));

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(4000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  FRONTEND_ORIGINS: list.transform((origins) => origins.map((o) => o.replace(/\/+$/, ''))),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  SESSION_HOURS: z.coerce.number().positive().max(720).default(12),
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  CLOUDINARY_CLOUD_NAME: optional,
  CLOUDINARY_API_KEY: optional,
  CLOUDINARY_API_SECRET: optional,
  CLOUDINARY_FOLDER: z.string().default('wedding'),
  RESEND_API_KEY: optional,
  EMAIL_FROM: optional,
  NOTIFY_EMAILS: list,
}).superRefine((env, ctx) => {
  if (env.NODE_ENV === 'production' && env.FRONTEND_ORIGINS.length === 0) {
    ctx.addIssue({ code: 'custom', path: ['FRONTEND_ORIGINS'], message: 'FRONTEND_ORIGINS is required in production' });
  }
  if (env.FRONTEND_ORIGINS.includes('*')) {
    ctx.addIssue({ code: 'custom', path: ['FRONTEND_ORIGINS'], message: 'List exact origins; * is not allowed' });
  }
});

let cached;

/** Parses process.env once and stops startup with a readable message if it is wrong. */
export function loadEnv() {
  if (cached) return cached;
  const result = schema.safeParse(process.env);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid environment configuration:\n${lines.join('\n')}`);
  }
  cached = result.data;
  return cached;
}
