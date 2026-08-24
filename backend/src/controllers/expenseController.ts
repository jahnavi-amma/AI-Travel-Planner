import { Response } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.js';
import prisma from '../config/prisma.js';

export async function logManualExpense(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { tripId, description, category, amount, currency, date } = req.body;

    if (!tripId || !description || !category || !amount) {
      return res.status(400).json({ error: 'Trip ID, description, category, and amount are required.' });
    }

    const trip = await prisma.trip.findFirst({
      where: { id: tripId, userId }
    });

    if (!trip) {
      return res.status(404).json({ error: 'Trip not found' });
    }

    const purchase = await prisma.purchase.create({
      data: {
        userId,
        tripId,
        description,
        category, // Flight, Hotel, Activity, Food, Other
        amount: parseFloat(amount),
        currency: currency || trip.currency,
        isManual: true,
        createdAt: date ? new Date(date) : new Date()
      }
    });

    return res.status(201).json(purchase);
  } catch (err) {
    console.error('Log expense error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getExpenseSummary(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user?.id;
    const { id: tripId } = req.params;

    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const trip = await prisma.trip.findFirst({
      where: { id: tripId, userId }
    });

    if (!trip) {
      return res.status(404).json({ error: 'Trip not found' });
    }

    const purchases = await prisma.purchase.findMany({
      where: { tripId, userId },
      orderBy: { createdAt: 'desc' }
    });

    const itinerary = JSON.parse(trip.itinerary);
    const estimates = itinerary.budgetBreakdown || {
      flightsEstimated: 0,
      lodgingEstimated: 0,
      foodEstimated: 0,
      activitiesEstimated: 0,
      totalEstimated: 0
    };

    // Calculate actual costs categorized
    const actuals = {
      Flight: 0,
      Hotel: 0,
      Activity: 0,
      Food: 0,
      Other: 0,
      totalActual: 0
    };

    purchases.forEach(p => {
      const amount = p.amount;
      actuals.totalActual += amount;

      if (p.category === 'Flight') actuals.Flight += amount;
      else if (p.category === 'Hotel') actuals.Hotel += amount;
      else if (p.category === 'Activity') actuals.Activity += amount;
      else if (p.category === 'Food') actuals.Food += amount;
      else actuals.Other += amount;
    });

    return res.json({
      tripId,
      currency: trip.currency,
      estimates: {
        Flight: estimates.flightsEstimated || 0,
        Hotel: estimates.lodgingEstimated || 0,
        Food: estimates.foodEstimated || 0,
        Activity: estimates.activitiesEstimated || 0,
        Total: estimates.totalEstimated || 0
      },
      actuals: {
        Flight: actuals.Flight,
        Hotel: actuals.Hotel,
        Food: actuals.Food,
        Activity: actuals.Activity,
        Other: actuals.Other,
        Total: actuals.totalActual
      },
      purchases
    });
  } catch (err) {
    console.error('Get expense summary error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
