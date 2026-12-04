import { Router } from 'express';
import {
  authenticateUser,
  requireActiveAccount,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { AppError, sendSuccess } from '../utils/response.ts';
import { imageUploadMiddleware, storeUploadedImage } from '../utils/upload.ts';

const router = Router();

router.post(
  '/image',
  authenticateUser,
  requireActiveAccount,
  imageUploadMiddleware.single('image'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!req.file) {
        throw new AppError(400, 'MISSING_FILE', 'Image file is required.');
      }

      const uploaded = await storeUploadedImage(req.file);
      return sendSuccess(res, 'Image uploaded successfully.', uploaded, 201);
    } catch (err) {
      next(err);
    }
  },
);

export default router;
