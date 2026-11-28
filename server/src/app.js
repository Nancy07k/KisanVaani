import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { getDBStatus } from './config/db.js';
import { attachRequestId, errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import chatRoutes from './routes/chatRoutes.js';
import cropRoutes from './routes/cropRoutes.js';
import schemeRoutes from './routes/schemeRoutes.js';
import weatherRoutes from './routes/weatherRoutes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(attachRequestId);

  const configuredOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          return callback(null, true);
        }
        if (configuredOrigins.includes(origin)) {
          return callback(null, true);
        }
        if (process.env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS policy.'));
      },
      credentials: false,
    })
  );

  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const aiConfigured = Boolean(apiKey && apiKey !== 'your_gemini_api_key_here');

    res.status(200).json({
      success: true,
      data: {
        status: 'ok',
        service: 'KisanVaani API',
        team: 'Bhoomimitr',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        aiConfigured,
        database: getDBStatus(),
      },
    });
  });

  app.use('/api/chat', chatRoutes);
  app.use('/api/weather', weatherRoutes);
  app.use('/api/crop', cropRoutes);
  app.use('/api/schemes', schemeRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;
