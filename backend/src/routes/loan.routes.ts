import { Router } from 'express';
import { createLoan, getLoans, updateLoanStatus } from '../controllers/loan.controller';
import { authenticateToken, requireAdmin } from '../middlewares/auth.middleware';

const router = Router();

router.get('/', authenticateToken, getLoans);
router.post('/', authenticateToken, createLoan);
router.patch('/:id', authenticateToken, requireAdmin, updateLoanStatus);

export default router;
