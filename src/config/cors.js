import cors from 'cors';
import { loadEnv } from './env.js';

export const isAllowedOrigin = (origin) => loadEnv().FRONTEND_ORIGINS.includes(origin);

export const corsMiddleware = () => cors({
  // Requests without an Origin (health checks, curl) receive no CORS headers.
  origin: (origin, done) => done(null, Boolean(origin) && isAllowedOrigin(origin)),
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
  maxAge: 600,
});
