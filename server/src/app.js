import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { isGroqConfigured } from './ai/llm.js';
import { isTavilyConfigured } from './ai/search/tavilySearch.js';
import authRoutes from './routes/authRoutes.js';
import careerRoutes from './routes/careerRoutes.js';
import counselorRoutes from './routes/counselorRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.clientOrigin,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api', apiLimiter);

  app.get('/api/health', (_req, res) => {
    const dbStateMap = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };
    res.json({
      status: 'ok',
      database: dbStateMap[mongoose.connection.readyState] || 'unknown',
      aiConfigured: {
        provider: 'groq',
        model: env.groqModel,
        groqKeySet: isGroqConfigured(),
        tavilySearchEnabled: isTavilyConfigured(),
      },
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/careers', careerRoutes);
  app.use('/api/counselor', counselorRoutes);
  app.use('/api/profile', profileRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
