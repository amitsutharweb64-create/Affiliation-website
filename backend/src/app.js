import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { health } from './controllers/public.controller.js';
import { client } from './middleware/client.js';
import { errors, missing } from './middleware/errors.js';
import adminRoutes from './routes/admin.routes.js';
import publicRoutes from './routes/public.routes.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1); // Render puts one proxy in front of the server
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env.frontendUrl, credentials: true }));
  app.use(compression());
  app.use(express.json({ limit: '300kb' }));
  app.use(cookieParser());
  app.use(client);
  app.get('/health', health);
  app.use('/api/v1/admin', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  }, adminRoutes);
  app.use('/api/v1', publicRoutes);
  app.use(missing);
  app.use(errors);
  return app;
}
