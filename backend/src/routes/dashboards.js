import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { checkSharingLimit, checkDashboardLimit } from '../middleware/planLimits.js';
import { sharedRateLimiter } from '../middleware/rateLimit.js';
import {
  createDashboard,
  getDashboards,
  getDashboardById,
  updateDashboard,
  deleteDashboard,
  duplicateDashboard,
  toggleShareDashboard,
  getSharedDashboard,
  createDashboardSchema,
  updateDashboardSchema,
  shareDashboardSchema,
} from '../controllers/dashboardController.js';

const router = Router();

// Public route - get shared dashboard (rate limited, no authentication required)
router.get('/shared/:shareToken', sharedRateLimiter, getSharedDashboard);

// Protected routes
router.post('/', authenticate, checkDashboardLimit, validate(createDashboardSchema), createDashboard);
router.get('/', authenticate, getDashboards);
router.get('/:id', authenticate, getDashboardById);
router.put('/:id', authenticate, validate(updateDashboardSchema), updateDashboard);
router.delete('/:id', authenticate, deleteDashboard);
router.post('/:id/duplicate', authenticate, checkDashboardLimit, duplicateDashboard);
router.post('/:id/share', authenticate, checkSharingLimit, validate(shareDashboardSchema), toggleShareDashboard);

export default router;
