import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { ArrowLeft, Check, ShieldCheck, AlertCircle, RefreshCw } from 'lucide-react';

interface BookingItem {
  id: string;
  type: 'Flight' | 'Hotel' | 'Activity';
  description: string;
  price: number;
  currency: string;
  checked: boolean;
}

interface Failure {
  itemId: string;
  description: string;
  error: string;
}

export default function Checkout() {
  const { id: tripId } = useParams<{ id: string }>();
  const { stepUpToken, stepUpVerify, authFetch } = useAuth();
  const navigate = useNavigate();

  // Step-up verification password states
  const [password, setPassword] = useState('');
  const [stepUpError, setStepUpError] = useState<string | null>(null);
  const [stepUpLoading, setStepUpLoading] = useState(false);

  // Booking states
  const [bookingItems, setBookingItems] = useState<BookingItem[]>([]);
  const [availableHotels, setAvailableHotels] = useState<any[]>([]);
  const [selectedHotelIndex, setSelectedHotelIndex] = useState<number>(0);
  const [tripDuration, setTripDuration] = useState<number>(1);
  const [currency, setCurrency] = useState('USD');
  const [cancellationPolicy, setCancellationPolicy] = useState('');
  
  const [bookingLoading, setBookingLoading] = useState(false);
  const [failures, setFailures] = useState<Failure[]>([]);
  const [successItems, setSuccessItems] = useState<any[]>([]);
  const [bookingSuccess, setBookingSuccess] = useState(false);

  useEffect(() => {
    if (stepUpToken) {
      loadCheckoutItems();
    }
  }, [stepUpToken, tripId]);

  const loadCheckoutItems = async () => {
    try {
      const res = await authFetch(`/api/trips/${tripId}`);
      if (res.ok) {
        const trip = await res.json();
        setCurrency(trip.currency);
        setTripDuration(trip.durationDays);
        
        const items: BookingItem[] = [];
        
        // Add Flight
        items.push({
          id: 'flight-item-1',
          type: 'Flight',
          description: `Roundtrip flights for ${trip.travelers} to ${trip.destination}`,
          price: trip.itinerary.budgetBreakdown.flightsEstimated || 250,
          currency: trip.currency,
          checked: true
        });

        // Parse grouped hotels
        const hotelsPool: any[] = [];
        const rh = trip.itinerary.recommendedHotels;
        if (rh) {
          if (Array.isArray(rh.budget)) hotelsPool.push(...rh.budget.map((h: any) => ({ ...h, tier: 'Budget' })));
          if (Array.isArray(rh.midRange)) hotelsPool.push(...rh.midRange.map((h: any) => ({ ...h, tier: 'Mid Range' })));
          if (Array.isArray(rh.luxury)) hotelsPool.push(...rh.luxury.map((h: any) => ({ ...h, tier: 'Luxury' })));
        }
        setAvailableHotels(hotelsPool);

        // Pick default hotel matching trip tier
        const defaultIdx = hotelsPool.findIndex(h => h.tier === trip.budgetTier);
        const activeIdx = defaultIdx !== -1 ? defaultIdx : 0;
        setSelectedHotelIndex(activeIdx);

        const defaultHotel = hotelsPool[activeIdx];
        if (defaultHotel) {
          items.push({
            id: 'hotel-item-1',
            type: 'Hotel',
            description: `${defaultHotel.name} (${defaultHotel.tier}) - ${trip.durationDays} nights`,
            price: defaultHotel.pricePerNight * trip.durationDays,
            currency: trip.currency,
            checked: true
          });
        }

        // Add Activities
        trip.itinerary.days.forEach((day: any) => {
          day.activities.forEach((act: any) => {
            items.push({
              id: act.id,
              type: 'Activity',
              description: `Day ${day.dayNumber}: ${act.title}`,
              price: act.cost,
              currency: trip.currency,
              checked: true
            });
          });
        });

        setBookingItems(items);
        setCancellationPolicy('Flexible cancellation: Free cancellation up to 24 hours prior to departure for flights and hotels.');
      }
    } catch (err) {
      console.error('Failed to load checkout details:', err);
    }
  };

  const handleStepUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStepUpError(null);
    setStepUpLoading(true);

    try {
      await stepUpVerify(password);
    } catch (err: any) {
      setStepUpError(err.message || 'Incorrect password.');
    } finally {
      setStepUpLoading(false);
    }
  };

  const handleHotelChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const idx = parseInt(e.target.value);
    setSelectedHotelIndex(idx);
    const hotel = availableHotels[idx];
    if (!hotel) return;

    setBookingItems(prev => prev.map(item => {
      if (item.type === 'Hotel') {
        return {
          ...item,
          description: `${hotel.name} (${hotel.tier}) - ${tripDuration} nights`,
          price: hotel.pricePerNight * tripDuration
        };
      }
      return item;
    }));
  };

  const handleCheckboxToggle = (id: string) => {
    setBookingItems(prev => prev.map(item => 
      item.id === id ? { ...item, checked: !item.checked } : item
    ));
  };

  const calculateTotal = () => {
    return bookingItems
      .filter(item => item.checked)
      .reduce((sum, item) => sum + item.price, 0);
  };

  const handleConfirmBooking = async () => {
    const itemsToBook = bookingItems.filter(item => item.checked);
    if (itemsToBook.length === 0) {
      alert('Please select at least one item to book.');
      return;
    }

    setBookingLoading(true);
    setFailures([]);
    setSuccessItems([]);

    try {
      const res = await authFetch('/api/booking/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tripId,
          items: itemsToBook.map(item => ({
            id: item.id,
            type: item.type,
            description: item.description,
            price: item.price,
            currency: item.currency
          }))
        })
      });

      const data = await res.json();
      if (res.ok) {
        if (data.failures && data.failures.length > 0) {
          setFailures(data.failures);
          setSuccessItems(data.successfulPurchases || []);
          
          setBookingItems(prev => prev.filter(item => {
            const wasBooked = data.successfulPurchases.some((p: any) => p.description.includes(item.description.substring(0, 15)));
            return !wasBooked;
          }));
        } else {
          setBookingSuccess(true);
          setSuccessItems(data.successfulPurchases || []);
        }
      } else {
        alert(data.error || 'Booking transaction failed.');
      }
    } catch (err) {
      alert('Network error processing checkout.');
    } finally {
      setBookingLoading(false);
    }
  };

  // STEP-UP AUTH CHECK COVER
  if (!stepUpToken) {
    return (
      <div className="min-h-full flex flex-col justify-center bg-slate-900 px-6 py-12 text-white">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <ShieldCheck className="h-12 w-12 text-indigo-400 mx-auto mb-4" />
          <h2 className="text-2xl font-extrabold tracking-tight">Security Verification Required</h2>
          <p className="mt-2 text-sm text-slate-400">
            For your security, please confirm your account password before proceeding with checkout booking.
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-slate-800 py-8 px-4 shadow-xl rounded-2xl border border-slate-700 sm:px-10">
            {stepUpError && (
              <div className="mb-4 bg-red-950/80 border-l-4 border-red-500 p-4 rounded-r-lg flex items-start space-x-2">
                <AlertCircle className="h-5 w-5 text-red-400 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-red-200 font-medium">{stepUpError}</p>
              </div>
            )}

            <form className="space-y-6" onSubmit={handleStepUpSubmit}>
              <div>
                <label htmlFor="confirmPw" className="block text-sm font-semibold text-slate-300">
                  Password
                </label>
                <div className="mt-1">
                  <input
                    id="confirmPw"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="appearance-none block w-full px-3.5 py-2.5 bg-slate-700 border border-slate-600 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                  />
                </div>
              </div>

              <div className="flex space-x-2">
                <Link
                  to={`/trip/${tripId}`}
                  className="flex-1 bg-slate-700 hover:bg-slate-600 text-slate-200 font-semibold py-3 px-4 rounded-xl text-xs text-center border border-slate-600 transition"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={stepUpLoading}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-4 rounded-xl text-xs transition"
                >
                  {stepUpLoading ? 'Verifying...' : 'Verify Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // BOOKING SUCCESS SCREEN
  if (bookingSuccess) {
    return (
      <div className="min-h-full flex flex-col justify-center bg-slate-50 px-6 py-12">
        <div className="max-w-md w-full mx-auto bg-white p-6 shadow-xl border border-slate-100 rounded-2xl text-center">
          <div className="bg-green-100 p-4 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-6">
            <Check className="h-8 w-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-black text-slate-900 leading-tight">Booking Confirmed!</h2>
          <p className="text-slate-500 text-sm mt-2">
            Your trip booking has been successfully finalized. Checkouts are saved in your purchase history.
          </p>

          <div className="my-6 bg-slate-50 p-4 rounded-xl text-left border border-slate-100 max-h-48 overflow-y-auto space-y-2">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Confirmations</p>
            {successItems.map((item, idx) => (
              <div key={idx} className="flex justify-between items-center text-xs p-2 bg-white rounded-lg border border-slate-200 shadow-2xs">
                <div>
                  <p className="font-semibold text-slate-800">{item.category}</p>
                  <p className="text-[10px] text-slate-400">{item.description}</p>
                </div>
                <span className="font-bold text-indigo-600 text-[10px] bg-indigo-50 px-2 py-0.5 rounded-full select-all">
                  {item.confirmationNum}
                </span>
              </div>
            ))}
          </div>

          <button
            onClick={() => navigate('/dashboard')}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 px-4 rounded-xl shadow-md transition"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-slate-50 flex flex-col pb-16">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 py-4 px-4 sticky top-0 z-10 shadow-sm flex items-center">
        <Link to={`/trip/${tripId}`} className="mr-3 text-slate-500 hover:text-indigo-600 transition">
          <ArrowLeft className="h-6 w-6" />
        </Link>
        <h1 className="font-extrabold text-slate-900 text-lg">Checkout & Book</h1>
      </header>

      <main className="flex-1 max-w-md w-full mx-auto px-4 py-8">
        
        {/* Partial failures warning */}
        {failures.length > 0 && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4 rounded-r-xl flex items-start space-x-3">
            <AlertCircle className="h-6 w-6 text-red-500 mt-0.5 flex-shrink-0" />
            <div className="text-xs text-red-950 font-medium">
              <span className="font-extrabold text-red-700 block text-sm">Partial Booking Failure</span>
              Some items could not be booked due to provider availability. You can retry booking the failed items below, or uncheck them to skip:
              <ul className="list-disc list-inside mt-2 space-y-1 text-[11px] text-red-800 font-normal">
                {failures.map((f, i) => (
                  <li key={i}>{f.description}: {f.error}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <div className="bg-white p-6 shadow-sm border border-slate-100 rounded-2xl space-y-6">
          
          {/* Hotel stay selection dropdown */}
          {availableHotels.length > 0 && (
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">Select Hotel Stay</label>
              <select
                value={selectedHotelIndex}
                onChange={handleHotelChange}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl shadow-sm text-xs bg-white focus:outline-none"
              >
                {availableHotels.map((h, i) => (
                  <option key={i} value={i}>
                    [{h.tier}] {h.name} - {h.pricePerNight} {currency}/night
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Checkout checklist items */}
          <div className="space-y-4">
            <h3 className="font-bold text-slate-700 text-xs mb-2 uppercase tracking-wide">Itemized Checkout Checklist</h3>
            
            {bookingLoading ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-3">
                <RefreshCw className="h-8 w-8 text-indigo-600 animate-spin" />
                <p className="text-xs text-slate-500 font-semibold">Communicating with booking providers...</p>
              </div>
            ) : (
              <div className="space-y-3">
                {bookingItems.map((item) => (
                  <label 
                    key={item.id} 
                    className={`flex items-start space-x-3 p-3 rounded-xl border cursor-pointer select-none transition ${
                      item.checked 
                        ? 'border-indigo-200 bg-indigo-50/20' 
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={() => handleCheckboxToggle(item.id)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4.5 w-4.5 mt-0.5"
                    />
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <span className="text-xs font-bold text-slate-800">{item.type}</span>
                        <span className="text-xs font-extrabold text-indigo-600">
                          {item.price} {item.currency}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{item.description}</p>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Pricing summary */}
          <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
            <span className="text-sm font-bold text-slate-500">Estimated Total:</span>
            <span className="text-xl font-black text-indigo-950">
              {calculateTotal()} {currency}
            </span>
          </div>

          {/* Cancellation summary */}
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-[10px] text-slate-500 leading-relaxed italic">
            {cancellationPolicy}
          </div>

          <button
            onClick={handleConfirmBooking}
            disabled={bookingLoading || bookingItems.length === 0}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 px-4 rounded-xl shadow-md transition disabled:bg-indigo-400"
          >
            {bookingLoading ? 'Processing Checkout...' : 'Confirm & Book'}
          </button>
        </div>
      </main>
    </div>
  );
}
