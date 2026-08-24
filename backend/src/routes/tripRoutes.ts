import { Router } from 'express';
import { 
  createTrip, 
  getTrips, 
  getTripById, 
  regenerateTripDay, 
  submitVote,
  saveItinerary
} from '../controllers/tripController.js';
import { authenticateToken } from '../middlewares/auth.js';

const router = Router();

router.post('/', authenticateToken, createTrip);
router.get('/', authenticateToken, getTrips);
router.get('/:id', authenticateToken, getTripById);
router.post('/:id/regenerate-day', authenticateToken, regenerateTripDay);
router.post('/:id/vote', authenticateToken, submitVote);
router.post('/:id/save', authenticateToken, saveItinerary);

export default router;
