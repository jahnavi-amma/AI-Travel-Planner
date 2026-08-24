import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes.js';
import tripRoutes from './routes/tripRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import expenseRoutes from './routes/expenseRoutes.js';
import prisma from './config/prisma.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: '*', // Allow frontend connection
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-step-up-token']
}));

app.use(express.json());

// Register API Routes
app.use('/api/auth', authRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/booking', bookingRoutes);
app.use('/api/expenses', expenseRoutes);

// Public share route (bypasses auth for read-only sharing)
app.get('/api/public/trips/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const trip = await prisma.trip.findUnique({
      where: { id },
      include: { votes: true }
    });

    if (!trip) {
      return res.status(404).json({ error: 'Trip itinerary not found or invalid share link.' });
    }

    return res.json({
      destination: trip.destination,
      durationDays: trip.durationDays,
      currency: trip.currency,
      travelers: trip.travelers,
      interests: JSON.parse(trip.interests),
      itinerary: JSON.parse(trip.itinerary),
      status: trip.status,
      votes: trip.votes
    });
  } catch (err) {
    console.error('Public trip fetch error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

app.listen(PORT, () => {
  console.log(`AI Travel Planner Server running on port ${PORT}`);
});
