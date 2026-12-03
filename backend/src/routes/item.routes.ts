import { Router } from 'express';
import {
  createItem,
  getCategories,
  getItems,
  updateItem,
} from '../controllers/item.controller';
import { authenticateToken, requireAdmin } from '../middlewares/auth.middleware';

const router = Router();

router.get('/', authenticateToken, getItems);
router.get('/categories', authenticateToken, getCategories);
router.post('/', authenticateToken, requireAdmin, createItem);
router.patch('/:id', authenticateToken, requireAdmin, updateItem);

export default router;
