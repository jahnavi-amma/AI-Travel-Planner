import { Response } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.js';
import prisma from '../config/prisma.js';
import { getItineraryService } from '../services/ItineraryService.js';

export async function createTrip(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { destination, durationDays, budgetTier, currency, travelers, interests } = req.body;

    // Direct Validation Errors
    const errors: Record<string, string> = {};
    if (!destination || destination.trim() === '') {
      errors.destination = 'Destination is required.';
    }
    if (!durationDays || Number(durationDays) <= 0) {
      errors.durationDays = 'Duration must be at least 1 day.';
    }
    if (!budgetTier || !['Budget', 'Mid Range', 'Luxury'].includes(budgetTier)) {
      errors.budgetTier = 'A valid budget tier is required.';
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ errors });
    }

    const durationDaysInt = parseInt(durationDays);
    const travelersInt = parseInt(travelers) || 1;
    const interestsList = Array.isArray(interests) ? interests : [];

    const itineraryService = getItineraryService();

    // Call service to generate
    const itineraryData = await itineraryService.generateItinerary({
      destination,
      durationDays: durationDaysInt,
      budgetTier,
      currency: currency || 'USD',
      interests: interestsList,
      travelers: travelersInt
    });

    // Save trip
    const trip = await prisma.trip.create({
      data: {
        userId,
        destination,
        durationDays: durationDaysInt,
        budgetTier,
        currency: currency || 'USD',
        travelers: travelersInt,
        interests: JSON.stringify(interestsList),
        itinerary: JSON.stringify(itineraryData),
        status: 'Planned'
      }
    });

    return res.status(201).json({
      ...trip,
      interests: interestsList,
      itinerary: itineraryData
    });
  } catch (err: any) {
    console.error('Create trip error:', err);
    return res.status(500).json({ error: 'Failed to generate itinerary. Please try again.' });
  }
}

export async function getTrips(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const trips = await prisma.trip.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { votes: true, purchases: true }
    });

    const parsedTrips = trips.map(trip => ({
      ...trip,
      interests: JSON.parse(trip.interests),
      itinerary: JSON.parse(trip.itinerary)
    }));

    return res.json(parsedTrips);
  } catch (err) {
    console.error('Get trips error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getTripById(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const trip = await prisma.trip.findFirst({
      where: { id, userId },
      include: { votes: true, purchases: true }
    });

    if (!trip) {
      return res.status(404).json({ error: 'Trip not found' });
    }

    return res.json({
      ...trip,
      interests: JSON.parse(trip.interests),
      itinerary: JSON.parse(trip.itinerary)
    });
  } catch (err) {
    console.error('Get trip error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export async function regenerateTripDay(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    const { dayNumber, guideline } = req.body;

    if (!userId) return res.status(401).json({ error: 'Unauthorized' });
    if (!dayNumber || isNaN(dayNumber)) {
      return res.status(400).json({ error: 'Valid day number is required' });
    }

    const trip = await prisma.trip.findFirst({
      where: { id, userId }
    });

    if (!trip) {
      return res.status(404).json({ error: 'Trip not found' });
    }

    const currentItinerary = JSON.parse(trip.itinerary);
    const interests = JSON.parse(trip.interests);

    const itineraryService = getItineraryService();
    const updatedItinerary = await itineraryService.regenerateDay({
      destination: trip.destination,
      durationDays: trip.durationDays,
      budgetTier: trip.budgetTier as any,
      currency: trip.currency,
      interests,
      travelers: trip.travelers
    }, currentItinerary, parseInt(dayNumber), guideline);

    // Update in database
    await prisma.trip.update({
      where: { id },
      data: { itinerary: JSON.stringify(updatedItinerary) }
    });

    return res.json(updatedItinerary);
  } catch (err) {
    console.error('Regenerate day error:', err);
    return res.status(500).json({ error: 'Failed to regenerate day. Please try again.' });
  }
}

export async function submitVote(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user?.id;
    const { id: tripId } = req.params;
    const { voterName, vote } = req.body;

    if (!userId) return res.status(401).json({ error: 'Unauthorized' });
    if (!voterName || !vote) {
      return res.status(400).json({ error: 'Voter name and vote selection are required.' });
    }

    const trip = await prisma.trip.findFirst({
      where: { id: tripId, userId }
    });

    if (!trip) {
      return res.status(404).json({ error: 'Trip not found' });
    }

    // Add or update vote
    const existingVote = await prisma.vote.findFirst({
      where: { tripId, voterName }
    });

    if (existingVote) {
      await prisma.vote.update({
        where: { id: existingVote.id },
        data: { vote }
      });
    } else {
      await prisma.vote.create({
        data: {
          tripId,
          voterName,
          vote
        }
      });
    }

    const allVotes = await prisma.vote.findMany({
      where: { tripId }
    });

    return res.json(allVotes);
  } catch (err) {
    console.error('Vote submission error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export async function saveItinerary(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    const { itinerary } = req.body;

    if (!userId) return res.status(401).json({ error: 'Unauthorized' });
    if (!itinerary) return res.status(400).json({ error: 'Itinerary content is required.' });

    const trip = await prisma.trip.findFirst({
      where: { id, userId }
    });

    if (!trip) {
      return res.status(404).json({ error: 'Trip not found' });
    }

    // Capture duration changes if a day was deleted
    const durationDays = itinerary.days ? itinerary.days.length : trip.durationDays;

    await prisma.trip.update({
      where: { id },
      data: { 
        itinerary: JSON.stringify(itinerary),
        durationDays
      }
    });

    return res.json({ message: 'Itinerary saved successfully.' });
  } catch (err) {
    console.error('Save itinerary error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
