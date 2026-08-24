import { Response } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.js';
import prisma from '../config/prisma.js';
import { getBookingProvider, BookingItem } from '../services/BookingProvider.js';
import { getNotificationService } from '../services/NotificationService.js';

export async function bookTripItems(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { tripId, items } = req.body; // items: BookingItem[]

    if (!tripId || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Trip ID and at least one item to book are required.' });
    }

    const trip = await prisma.trip.findFirst({
      where: { id: tripId, userId }
    });

    if (!trip) {
      return res.status(404).json({ error: 'Trip not found' });
    }

    const provider = getBookingProvider();
    const results = await provider.book(items);

    const successfulPurchases: any[] = [];
    const failures: any[] = [];

    for (const result of results) {
      const originalItem = items.find(i => i.id === result.itemId);
      if (!originalItem) continue;

      if (result.status === 'SUCCESS' && result.confirmationNumber) {
        // Map BookingProvider types to Purchase categories:
        // 'Flight' -> 'Flight', 'Hotel' -> 'Hotel', 'Activity' -> 'Activity'
        const category = originalItem.type;
        
        const purchase = await prisma.purchase.create({
          data: {
            userId,
            tripId,
            description: originalItem.description,
            category,
            amount: originalItem.price,
            currency: originalItem.currency,
            confirmationNum: result.confirmationNumber,
            isManual: false
          }
        });
        successfulPurchases.push(purchase);
      } else {
        failures.push({
          itemId: result.itemId,
          description: originalItem.description,
          error: result.error || 'Failed to book item.'
        });
      }
    }

    // Update trip status to "Booked" if we successfully booked something
    if (successfulPurchases.length > 0) {
      await prisma.trip.update({
        where: { id: tripId },
        data: { status: 'Booked' }
      });

      // Send email/SMS notifications
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (user) {
        const notifier = getNotificationService();
        const emailSubject = `Trip Booking Confirmed for ${trip.destination}!`;
        const emailBody = `Hi ${user.username},\n\nYour trip booking for ${trip.destination} was successful! Here are your booking details:\n` +
          successfulPurchases.map(p => `- ${p.category}: ${p.description} (Confirmation: ${p.confirmationNum})`).join('\n') +
          `\n\nTotal Paid: ${successfulPurchases.reduce((s, p) => s + p.amount, 0)} ${trip.currency}\n\nHappy travels!\n- AI Travel Planner Team`;
        
        await notifier.sendEmail(user.email, emailSubject, emailBody);
        await notifier.sendSMS(user.email, `Your booking for ${trip.destination} is confirmed. ${successfulPurchases.length} items booked!`);
      }
    }

    return res.json({
      message: failures.length === 0 
        ? 'All items booked successfully!' 
        : 'Some items could not be booked.',
      successfulPurchases,
      failures
    });
  } catch (err) {
    console.error('Checkout error:', err);
    return res.status(500).json({ error: 'Booking process failed. Please try again.' });
  }
}
