import { Router } from 'express';
import multer from 'multer';
import { handleAnalyzeCrop } from '../controllers/cropController.js';
import { MAX_IMAGE_BYTES } from '../services/cropService.js';
import { cropRateLimiter } from '../middleware/errorMiddleware.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 1,
  },
});

const router = Router();

router.post('/analyze', cropRateLimiter, upload.single('image'), handleAnalyzeCrop);

export default router;
