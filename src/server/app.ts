
import fs from 'node:fs';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';

import { pool } from '../db/index.ts';
import { config } from './config.ts';
import { openApiSpec } from './docs/openapi.ts';

import { csrfProtection } from './middleware/csrf.ts';
import { errorHandler } from './middleware/errorHandler.ts';
import { apiRateLimiter } from './middleware/rateLimit.ts';

import adminRoutes from './routes/admin.routes.ts';
import authRoutes from './routes/auth.routes.ts';
import checkinsRoutes from './routes/checkins.routes.ts';
import meRoutes from './routes/me.routes.ts';
import organizerRoutes from './routes/organizer.routes.ts';
import publicRoutes from './routes/public.routes.ts';
import uploadRoutes from './routes/upload.routes.ts';

import { sendError } from './utils/response.ts';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  // Security headers
  app.use(
    helmet({
      frameguard: false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    }),
  );

  // CORS configuration
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }

        if (config.allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }

        // Allow same-host dynamic Cloud Run preview URLs
        try {
          const parsed = new URL(origin);

          if (
            parsed.hostname.endsWith('.run.app') ||
            parsed.hostname === 'localhost'
          ) {
            callback(null, true);
            return;
          }
        } catch {
          // Ignore invalid origins
        }

        callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    }),
  );

  // Request parsing
  app.use(cookieParser());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Static uploads
  fs.mkdirSync(config.uploadDir, { recursive: true });
  app.use('/uploads', express.static(config.uploadDir));

  // Health endpoint with database readiness check
  app.get('/api/health', async (_req, res) => {
    let databaseConnected = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    try {
      await Promise.race([
        pool.query('SELECT 1'),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            reject(new Error('Database health check timed out'));
          }, 3000);
        }),
      ]);

      databaseConnected = true;
    } catch (error) {
      const dbError = error as {
        name?: unknown;
        code?: unknown;
        message?: unknown;
      };

      console.error('[health] Database readiness check failed:', {
        name:
          typeof dbError.name === 'string'
            ? dbError.name
            : 'UnknownError',
        code:
          typeof dbError.code === 'string'
            ? dbError.code
            : 'NO_CODE',
        message:
          typeof dbError.message === 'string'
            ? dbError.message
            : 'No error message',
      });

      databaseConnected = false;
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
    }

    return res.status(databaseConnected ? 200 : 503).json({
      success: databaseConnected,
      message: databaseConnected
        ? 'EventHub API healthy'
        : 'EventHub API degraded',
      data: {
        status: databaseConnected ? 'ok' : 'degraded',
        databaseConnected,
      },
    });
  });

  // Swagger / OpenAPI docs
  app.get('/api/docs.json', (_req, res) => res.json(openApiSpec));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  // API v1 rate limiting and CSRF protection
  app.use('/api/v1', apiRateLimiter, csrfProtection);

  // Versioned API routes
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1', publicRoutes);
  app.use('/api/v1', meRoutes);
  app.use('/api/v1/organizer', organizerRoutes);
  app.use('/api/v1', checkinsRoutes);
  app.use('/api/v1/admin', adminRoutes);
  app.use('/api/v1/uploads', uploadRoutes);

  // Unknown API routes return consistent JSON 404
  app.use('/api', (_req, res) => {
    sendError(res, 404, 'NOT_FOUND', 'API endpoint not found.');
  });

  // Global error handler
  app.use(errorHandler);

  return app;
}
