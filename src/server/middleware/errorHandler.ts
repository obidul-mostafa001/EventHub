import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { AppError, sendError } from '../utils/response.ts';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (err instanceof AppError) {
    return sendError(res, err.statusCode, err.code, err.message, err.errors);
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendError(res, 400, 'FILE_TOO_LARGE', 'Uploaded image must be 5MB or smaller.');
    }
    return sendError(res, 400, 'UPLOAD_ERROR', err.message);
  }

  console.error('Unhandled backend error:', err);
  return sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected server error occurred.');
}
