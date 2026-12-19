import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { checkAiLimit } from '../middleware/planLimits.js';
import {
  generateInsights,
  chatWithData,
  getChatHistory,
} from '../controllers/insightController.js';

const router = Router();

router.post('/generate', authenticate, checkAiLimit, generateInsights);
router.post('/chat', authenticate, checkAiLimit, chatWithData);
router.get('/chat/:dashboardId', authenticate, getChatHistory);

export default router;
