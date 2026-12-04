import type { NextFunction, Request, Response } from 'express';
import { config } from '../config.ts';
import { AppError } from '../utils/response.ts';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function csrfProtection(req: Request, _res: Response, next: NextFunction) {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    return next();
  }

  const origin = req.headers.origin;
  const host = req.get('x-forwarded-host') || req.get('host');

  if (origin) {
    let originAllowed = config.allowedOrigins.includes(origin);
    if (!originAllowed && host) {
      try {
        const parsed = new URL(origin);
        originAllowed = parsed.host === host;
      } catch {
        originAllowed = false;
      }
    }
    if (!originAllowed) {
      return next(new AppError(403, 'CSRF_ORIGIN_MISMATCH', 'Cross-origin request rejected.'));
    }
  }

  // For cookie-authenticated auth endpoints (/refresh, /logout) without Bearer authorization,
  // verify custom anti-CSRF header when invoked from a browser context.
  const isCookieAuthRoute =
    req.path === '/api/v1/auth/refresh' || req.path === '/api/v1/auth/logout';
  if (isCookieAuthRoute && req.headers.cookie && !config.isTest) {
    const requestedWith = req.get('x-requested-with');
    if (requestedWith !== 'EventHub-Client') {
      return next(
        new AppError(403, 'CSRF_HEADER_REQUIRED', 'Missing anti-CSRF request header.'),
      );
    }
  }

  next();
}
