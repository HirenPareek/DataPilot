import { Router } from 'express';
import multer from 'multer';
import { authenticate } from '../middleware/auth.js';
import { createUpload } from '../middleware/upload.js';
import { checkUploadLimit, PLAN_LIMITS } from '../middleware/planLimits.js';
import { sharedRateLimiter } from '../middleware/rateLimit.js';
import {
  uploadFile,
  getFiles,
  deleteFile,
  previewFile,
  getFileData,
  getSharedFileData,
} from '../controllers/fileController.js';

const router = Router();

// Enforce per-plan file size limit before Multer writes the file to disk
const handleMulterUpload = (req, res, next) => {
  const plan = PLAN_LIMITS[req.org?.plan] || PLAN_LIMITS.FREE;
  const uploadSingle = createUpload(plan.maxFileSize).single('file');
  uploadSingle(req, res, (err) => {
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return res.status(403).json({
        error: `File size exceeds the limit for your plan (${plan.maxFileSize / (1024 * 1024)}MB). Please upgrade.`,
        code: 'LIMIT_EXCEEDED',
      });
    }
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    next();
  });
};

router.post('/upload', authenticate, checkUploadLimit, handleMulterUpload, uploadFile);
router.get('/', authenticate, getFiles);
router.get('/:id/preview', authenticate, previewFile);
router.get('/:id/data', authenticate, getFileData);
router.delete('/:id', authenticate, deleteFile);

// Public endpoint: serve file data for shared dashboards (rate limited, no auth required)
router.get('/shared/:shareToken/data', sharedRateLimiter, getSharedFileData);

export default router;
