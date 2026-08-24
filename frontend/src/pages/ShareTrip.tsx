import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Plane, Calendar, Users, Hotel } from 'lucide-react';

interface Activity {
  id: string;
  time: string;
  title: string;
  description: string;
  cost: number;
  currency: string;
}

interface DayItinerary {
  dayNumber: number;
  theme: string;
  activities: Activity[];
}

interface RecommendedHotel {
  name: string;
  description: string;
  pricePerNight: number;
  whyChooseThis: string;
}

interface GroupedHotels {
  budget: RecommendedHotel[];
  midRange: RecommendedHotel[];
  luxury: RecommendedHotel[];
}

interface PackingItem {
  item: string;
  category: 'essential' | 'seasonal' | 'optional';
  packed: boolean;
}

interface Itinerary {
  days: DayItinerary[];
  budgetBreakdown: {
    flightsEstimated: number;
    lodgingEstimated: number;
    foodEstimated: number;
    activitiesEstimated: number;
    totalEstimated: number;
  };
  recommendedHotels: GroupedHotels;
  packingChecklist: PackingItem[];
  tradeOffs: string;
}

interface Vote {
  id: string;
  voterName: string;
  vote: 'Approve' | 'Reject';
}

interface SharedTrip {
  destination: string;
  durationDays: number;
  budgetTier: string;
  currency: string;
  travelers: number;
  interests: string[];
  itinerary: Itinerary;
  status: string;
  votes: Vote[];
}

export default function ShareTrip() {
  const { id } = useParams<{ id: string }>();
  const [trip, setTrip] = useState<SharedTrip | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchPublicTrip();
  }, [id]);

  const fetchPublicTrip = async () => {
    try {
      const res = await fetch(`/api/public/trips/${id}`);
      if (res.ok) {
        const data = await res.json();
        setTrip(data);
      } else {
        setError('Shared trip plan not found or invalid link.');
      }
    } catch (err) {
      setError('Failed to connect to servers.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-full flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (error || !trip) {
    return (
      <div className="min-h-full bg-slate-50 flex flex-col justify-center items-center p-6 text-center">
        <p className="text-slate-500 font-bold">{error || 'Trip not found.'}</p>
        <Link to="/" className="text-indigo-600 font-semibold mt-4">Go to Landing Page</Link>
      </div>
    );
  }

  const approvalCount = trip.votes.filter(v => v.vote === 'Approve').length;

  // Flatten hotels list for displaying all recommended stays on share page
  const hotelsPool: any[] = [];
  const rh = trip.itinerary.recommendedHotels;
  if (rh) {
    if (Array.isArray(rh.budget)) hotelsPool.push(...rh.budget.map((h: any) => ({ ...h, tier: 'Budget' })));
    if (Array.isArray(rh.midRange)) hotelsPool.push(...rh.midRange.map((h: any) => ({ ...h, tier: 'Mid Range' })));
    if (Array.isArray(rh.luxury)) hotelsPool.push(...rh.luxury.map((h: any) => ({ ...h, tier: 'Luxury' })));
  }

  return (
    <div className="min-h-full bg-slate-50 flex flex-col pb-16">
      {/* Header Banner */}
      <header className="bg-gradient-to-r from-indigo-900 to-indigo-950 text-white py-6 px-4 text-center">
        <div className="flex justify-center items-center space-x-2 mb-2">
          <Plane className="h-5 w-5 text-indigo-400 rotate-45" />
          <span className="font-extrabold text-sm tracking-tight text-indigo-300">Shared AI Travel Plan</span>
        </div>
        <h1 className="text-3xl font-black">{trip.destination}</h1>
        <p className="text-xs text-indigo-200 mt-1">
          {trip.durationDays} Days | {trip.budgetTier} Tier
        </p>
      </header>

      <main className="flex-1 max-w-md w-full mx-auto px-4 py-8 space-y-8">
        
        {/* Core details bar */}
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex justify-around text-center">
          <div>
            <span className="block text-xs font-bold text-slate-400 uppercase">Duration</span>
            <span className="block text-sm font-extrabold text-slate-800 mt-1">{trip.durationDays} Days</span>
          </div>
          <div className="border-r border-slate-200"></div>
          <div>
            <span className="block text-xs font-bold text-slate-400 uppercase">Status</span>
            <span className={`block text-xs font-extrabold mt-1 px-2.5 py-0.5 rounded-full uppercase ${
              trip.status === 'Booked' ? 'bg-green-100 text-green-800' : 'bg-indigo-50 text-indigo-700'
            }`}>
              {trip.status}
            </span>
          </div>
          {trip.travelers > 1 && (
            <>
              <div className="border-r border-slate-200"></div>
              <div>
                <span className="block text-xs font-bold text-slate-400 uppercase">Approvals</span>
                <span className="block text-sm font-extrabold text-green-600 mt-1">{approvalCount} votes</span>
              </div>
            </>
          )}
        </div>

        {/* Itinerary Timeline */}
        <div className="space-y-4">
          <h2 className="font-black text-slate-800 text-lg">Daily Schedule</h2>
          {trip.itinerary.days.map((day) => (
            <div key={day.dayNumber} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-100">
                <h4 className="font-extrabold text-slate-800 text-sm">Day {day.dayNumber}</h4>
                <p className="text-xs text-slate-400 mt-0.5 font-semibold">{day.theme}</p>
              </div>
              <div className="p-4 space-y-4">
                {day.activities.map((act) => (
                  <div key={act.id} className="relative pl-4 border-l-2 border-indigo-200 pb-2">
                    <div className="absolute -left-[6px] top-1.5 h-2.5 w-2.5 bg-indigo-500 rounded-full"></div>
                    <span className="text-[9px] font-extrabold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full uppercase tracking-wider">{act.time}</span>
                    <h5 className="font-bold text-slate-900 text-sm mt-1">{act.title}</h5>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{act.description}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Hotels recommendations */}
        <div className="space-y-4">
          <h2 className="font-black text-slate-800 text-lg">Hotel Stays</h2>
          <div className="space-y-4">
            {hotelsPool.map((hotel, idx) => (
              <div key={idx} className="bg-white p-5 border border-slate-100 rounded-2xl shadow-sm">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="inline-flex text-[9px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full uppercase tracking-wider mb-1.5">{hotel.tier}</span>
                    <h4 className="font-bold text-slate-900 text-sm">{hotel.name}</h4>
                  </div>
                  <span className="font-bold text-indigo-600 text-xs">{hotel.pricePerNight} {trip.currency}/night</span>
                </div>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">{hotel.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* AI Trade Off Summary panel */}
        <div className="bg-indigo-950 text-indigo-100 p-5 rounded-2xl shadow-md">
          <h4 className="font-bold text-sm tracking-wide uppercase text-indigo-300">Decision Rationale</h4>
          <p className="text-xs mt-2.5 leading-relaxed font-light">{trip.itinerary.tradeOffs}</p>
        </div>
      </main>
    </div>
  );
}
