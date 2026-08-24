import { Router } from 'express';
import { bookTripItems } from '../controllers/bookingController.js';
import { authenticateToken, requireStepUp } from '../middlewares/auth.js';

const router = Router();

router.post('/checkout', authenticateToken, requireStepUp, bookTripItems);

export default router;
