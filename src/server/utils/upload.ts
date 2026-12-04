import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import { config } from '../config.ts';
import { AppError } from './response.ts';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);

export const imageUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
      cb(
        new AppError(
          400,
          'INVALID_FILE_TYPE',
          'Only JPG, PNG, WEBP, and GIF image files up to 5MB are allowed.',
        ),
      );
      return;
    }
    cb(null, true);
  },
});

function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET,
  );
}

export async function storeUploadedImage(file: Express.Multer.File): Promise<{
  url: string;
  storage: 'cloudinary' | 'local';
}> {
  if (config.isProd && isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });

    const url = await new Promise<string>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'eventhub',
          resource_type: 'image',
        },
        (err, result) => {
          if (err || !result?.secure_url) {
            reject(err || new Error('Cloudinary upload failed'));
            return;
          }
          resolve(result.secure_url);
        },
      );
      stream.end(file.buffer);
    });

    return { url, storage: 'cloudinary' };
  }

  fs.mkdirSync(config.uploadDir, { recursive: true });
  const ext = MIME_TO_EXT[file.mimetype] || '.jpg';
  const safeName = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`;
  const resolvedPath = path.resolve(config.uploadDir, safeName);

  if (!resolvedPath.startsWith(config.uploadDir + path.sep)) {
    throw new AppError(400, 'INVALID_PATH', 'Invalid upload file path');
  }

  await fs.promises.writeFile(resolvedPath, file.buffer);
  return { url: `/uploads/${safeName}`, storage: 'local' };
}
