import { Router } from 'express';
import {
  getInventoryLogs,
  getOverdueReport,
  getPopularItems,
  getUtilizationReport,
} from '../controllers/report.controller';
import { authenticateToken, requireAdmin } from '../middlewares/auth.middleware';

const router = Router();

router.get('/overdue', authenticateToken, requireAdmin, getOverdueReport);
router.get('/utilization', authenticateToken, requireAdmin, getUtilizationReport);
router.get('/popular', authenticateToken, requireAdmin, getPopularItems);
router.get('/logs', authenticateToken, requireAdmin, getInventoryLogs);

export default router;
