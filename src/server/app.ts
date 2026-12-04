import fs from 'node:fs';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { resolveDatabaseProvider, resolveRuntimeDbConfig } from '../db/config.ts';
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

const REQUIRED_NEON_KEYS = [
  'DATABASE_PROVIDER',
  'NEON_HOST',
  'NEON_MIGRATION_HOST',
  'NEON_PORT',
  'NEON_DB_NAME',
  'NEON_USER',
  'NEON_PASSWORD',
  'NEON_ADMIN_USER',
  'NEON_ADMIN_PASSWORD',
  'NEON_SSL',
  'NEON_TEST_HOST',
  'NEON_TEST_DB_NAME',
  'NEON_TEST_USER',
  'NEON_TEST_PASSWORD',
] as const;

export function getServerEnvDiagnostic() {
  const presence = Object.fromEntries(
    REQUIRED_NEON_KEYS.map((key) => [key, Boolean(process.env[key] && process.env[key]!.trim() !== '')]),
  );

  let resolvedProvider: string | null = null;
  let runtimeProvider: string | null = null;
  let tlsRejectUnauthorized: boolean | null = null;
  let configError: string | null = null;

  try {
    resolvedProvider = resolveDatabaseProvider(process.env);
    const runtimeCfg = resolveRuntimeDbConfig(process.env);
    runtimeProvider = runtimeCfg.provider;
    tlsRejectUnauthorized =
      typeof runtimeCfg.ssl === 'object' && runtimeCfg.ssl !== null
        ? runtimeCfg.ssl.rejectUnauthorized
        : false;
  } catch (err) {
    configError = err instanceof Error ? err.message : 'Unknown database config error';
  }

  return {
    pid: process.pid,
    rawDatabaseProviderSet: Boolean(process.env.DATABASE_PROVIDER?.trim()),
    rawDatabaseProviderValue:
      process.env.DATABASE_PROVIDER?.trim().toLowerCase() === 'neon'
        ? 'neon'
        : process.env.DATABASE_PROVIDER?.trim().toLowerCase() === 'cloudsql'
          ? 'cloudsql'
          : process.env.DATABASE_PROVIDER?.trim()
            ? 'other'
            : 'unset',
    resolvedProvider,
    runtimeProvider,
    neonSslIsTrue: process.env.NEON_SSL === 'true',
    tlsRejectUnauthorized,
    cloudSqlFallbackUsed: runtimeProvider === 'cloudsql' && resolvedProvider === 'neon',
    presence,
    configValid: configError === null,
    configError,
  };
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      frameguard: false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    }),
  );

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
          if (parsed.hostname.endsWith('.run.app') || parsed.hostname === 'localhost') {
            callback(null, true);
            return;
          }
        } catch {
          // ignore
        }
        callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    }),
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  fs.mkdirSync(config.uploadDir, { recursive: true });
  app.use('/uploads', express.static(config.uploadDir));

  // Health endpoint (includes temporary non-secret env diagnostic)
  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      message: 'EventHub API healthy',
      data: {
        status: 'ok',
        envDiagnostic: getServerEnvDiagnostic(),
      },
    });
  });

  // Swagger / OpenAPI docs
  app.get('/api/docs.json', (_req, res) => res.json(openApiSpec));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  // API v1 rate limiting & CSRF protection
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

  app.use(errorHandler);
  return app;
}
