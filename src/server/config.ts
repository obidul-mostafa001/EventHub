import crypto from 'node:crypto';
import path from 'node:path';

declare global {
  var _eventHubRuntimeSecrets:
    | {
        accessSecret: string;
        refreshSecret: string;
        qrSecret: string;
      }
    | undefined;
}

function getRuntimeSecrets() {
  if (!global._eventHubRuntimeSecrets) {
    global._eventHubRuntimeSecrets = {
      accessSecret: crypto.randomBytes(32).toString('hex'),
      refreshSecret: crypto.randomBytes(32).toString('hex'),
      qrSecret: crypto.randomBytes(32).toString('hex'),
    };
  }
  return global._eventHubRuntimeSecrets;
}

const runtimeSecrets = getRuntimeSecrets();

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test' || process.env.VITEST === 'true',
  port: Number(process.env.PORT || 3000),
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || runtimeSecrets.accessSecret,
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || runtimeSecrets.refreshSecret,
  qrSigningSecret: process.env.QR_SIGNING_SECRET || runtimeSecrets.qrSecret,
  accessTokenTtl: process.env.JWT_ACCESS_TTL || '15m',
  refreshTokenDays: Number(process.env.JWT_REFRESH_DAYS || 7),
  appTimezone: process.env.APP_TIMEZONE || 'Asia/Dhaka',
  uploadDir: path.resolve(process.cwd(), 'uploads'),
  allowedOrigins: [
    ...(process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(',').map((s) => s.trim()) : []),
    ...(process.env.APP_URL ? [process.env.APP_URL.trim()] : []),
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ].filter(Boolean),
};
