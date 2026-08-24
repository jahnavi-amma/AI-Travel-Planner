import { Router } from 'express';
import { logManualExpense, getExpenseSummary } from '../controllers/expenseController.js';
import { authenticateToken } from '../middlewares/auth.js';

const router = Router();

router.post('/', authenticateToken, logManualExpense);
router.get('/:id/summary', authenticateToken, getExpenseSummary);

export default router;
