import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-12345';
const STEP_UP_SECRET = process.env.STEP_UP_SECRET || 'step-up-secret-key-54321';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    username: string;
    email: string;
  };
}

export function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token missing' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Access token invalid or expired' });
    }
    req.user = user as AuthenticatedRequest['user'];
    next();
  });
}

export function requireStepUp(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const stepUpHeader = req.headers['x-step-up-token'];
  const token = stepUpHeader as string;

  if (!token) {
    return res.status(401).json({ error: 'Step-up re-authentication required' });
  }

  jwt.verify(token, STEP_UP_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Step-up verification expired or invalid. Please re-authenticate.' });
    }
    next();
  });
}
