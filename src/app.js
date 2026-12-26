import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { loadEnv } from './config/env.js';
import { corsMiddleware } from './config/cors.js';
import { isDatabaseReady } from './config/database.js';
import { isLocalStorage, LOCAL_UPLOAD_DIR } from './services/cloudinaryService.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import weddingRoutes from './routes/weddingRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import galleryRoutes from './routes/galleryRoutes.js';
import wishRoutes from './routes/wishRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

export function createApp() {
  const env = loadEnv();
  const app = express();
  app.set('trust proxy', env.TRUST_PROXY);

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(corsMiddleware());

  app.get('/api/health', (req, res) => {
    const ready = isDatabaseReady();
    res.status(ready ? 200 : 503).json({ success: ready, data: { database: ready ? 'connected' : 'unavailable' } });
  });

  if (isLocalStorage()) app.use('/uploads', express.static(LOCAL_UPLOAD_DIR));

  app.use('/api', generalLimiter);
  app.use(express.json({ limit: '200kb' }));
  app.use(cookieParser());

  app.use('/api/wedding', weddingRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/gallery', galleryRoutes);
  app.use('/api/wishes', wishRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
