import { Router } from 'express';
import { 
  signup, 
  login, 
  verifyMfa, 
  refreshToken, 
  stepUp, 
  registerPasskey, 
  loginPasskey 
} from '../controllers/authController.js';
import { authenticateToken } from '../middlewares/auth.js';

const router = Router();

router.post('/signup', signup);
router.post('/login', login);
router.post('/verify-mfa', verifyMfa);
router.post('/refresh', refreshToken);
router.post('/step-up', authenticateToken, stepUp);

// Passkey routes
router.post('/passkey/register', authenticateToken, registerPasskey);
router.post('/passkey/login', loginPasskey);

export default router;
