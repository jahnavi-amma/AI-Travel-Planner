export interface BookingItem {
  id: string;
  type: 'Flight' | 'Hotel' | 'Activity';
  description: string;
  price: number;
  currency: string;
}

export interface BookingResult {
  itemId: string;
  status: 'SUCCESS' | 'FAILED';
  confirmationNumber?: string;
  error?: string;
}

export interface BookingProvider {
  book(items: BookingItem[]): Promise<BookingResult[]>;
}

export class MockBookingProvider implements BookingProvider {
  async book(items: BookingItem[]): Promise<BookingResult[]> {
    // Artificial latency
    await new Promise(resolve => setTimeout(resolve, 1000));

    return items.map(item => {
      // Simulate booking failures: if description has "fail" or a simple deterministic trigger for testing
      // E.g., if price is exactly 999 or contains "unstable", let's fail it.
      // Let's fail activities with "fail" in description, or a 15% random chance if requested for testing.
      const shouldFail = item.description.toLowerCase().includes('fail') || 
                         (item.type === 'Activity' && Math.random() < 0.15);

      if (shouldFail) {
        return {
          itemId: item.id,
          status: 'FAILED',
          error: `Provider rejected the booking request for ${item.type} (${item.description}) due to seat/room unavailability.`
        };
      }

      const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
      const randomNum = Math.floor(1000 + Math.random() * 9000);
      return {
        itemId: item.id,
        status: 'SUCCESS',
        confirmationNumber: `MOCK-CONF-${item.type.substring(0, 1)}${randomSuffix}${randomNum}`
      };
    });
  }
}

export function getBookingProvider(): BookingProvider {
  return new MockBookingProvider();
}
