import 'express-async-errors';
import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import apiRouter from './routes';
import { notFoundHandler, errorHandler } from './middleware/error.middleware';

export function createApp(): Application {
  const app = express();

  // --- Security & parsing middleware ---
  app.use(helmet());
  app.use(
    cors({
      origin: env.clientOrigin,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));

  // --- Logging ---
  app.use(morgan(env.isProduction ? 'combined' : 'dev'));

  // --- Health check ---
  app.get('/health', (req, res) => {
    res.json({ success: true, message: 'HMS API is running', env: env.nodeEnv });
  });

  // --- API routes ---
  app.use('/api', apiRouter);

  // --- 404 + error handling (must be last) ---
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}