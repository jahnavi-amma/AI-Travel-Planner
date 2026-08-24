import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { useTranslation } from '../hooks/useTranslation.js';
import { 
  ArrowLeft, Hotel as HotelIcon, CheckSquare, Plus, Trash2, RefreshCw, 
  DollarSign, Check, Users, CreditCard, Share2, Printer, AlertTriangle, ChevronDown, ChevronUp, Edit2
} from 'lucide-react';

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

interface Trip {
  id: string;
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

export default function ItineraryDetails() {
  const { id } = useParams<{ id: string }>();
  const { authFetch } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [trip, setTrip] = useState<Trip | null>(null);
  const [activeTab, setActiveTab] = useState<'itinerary' | 'hotels' | 'packing' | 'share-vote'>('itinerary');
  const [hotelClassTab, setHotelClassTab] = useState<'budget' | 'midRange' | 'luxury'>('midRange');

  // Collapse state for days
  const [expandedDays, setExpandedDays] = useState<Record<number, boolean>>({ 1: true });

  // Custom guideline input per day
  const [guidelines, setGuidelines] = useState<Record<number, string>>({});

  // Loading/editing states
  const [loading, setLoading] = useState(true);
  const [regenLoading, setRegenLoading] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Add activity states
  const [showAddModal, setShowAddModal] = useState(false);
  const [targetDayForAdd, setTargetDayForAdd] = useState<number>(1);
  const [newActTitle, setNewActTitle] = useState('');
  const [newActDesc, setNewActDesc] = useState('');
  const [newActTime, setNewActTime] = useState('10:00 AM');
  const [newActCost, setNewActCost] = useState('0');

  // Voting states
  const [voterName, setVoterName] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchTripDetails();
  }, [id]);

  const fetchTripDetails = async () => {
    try {
      const res = await authFetch(`/api/trips/${id}`);
      if (res.ok) {
        const data = await res.json();
        setTrip(data);
        
        // Match default hotel tier tab to trip budget preference
        if (data.budgetTier === 'Budget') setHotelClassTab('budget');
        else if (data.budgetTier === 'Luxury') setHotelClassTab('luxury');
        else setHotelClassTab('midRange');
      } else {
        setError('Failed to load trip details.');
      }
    } catch (err) {
      setError('Connection error.');
    } finally {
      setLoading(false);
    }
  };

  const toggleDayCollapse = (dayNum: number) => {
    setExpandedDays(prev => ({
      ...prev,
      [dayNum]: !prev[dayNum]
    }));
  };

  // Activity Actions
  const handleAddActivity = async () => {
    if (!trip || !newActTitle.trim()) return;

    const newActivity: Activity = {
      id: `act-manual-${Math.random().toString(36).substring(2, 6)}`,
      time: newActTime,
      title: newActTitle,
      description: newActDesc,
      cost: parseFloat(newActCost) || 0,
      currency: trip.currency
    };

    const updatedItinerary = { ...trip.itinerary };
    updatedItinerary.days = updatedItinerary.days.map(d => {
      if (d.dayNumber === targetDayForAdd) {
        return {
          ...d,
          activities: [...d.activities, newActivity].sort((a, b) => a.time.localeCompare(b.time))
        };
      }
      return d;
    });

    const activitiesEstimated = updatedItinerary.days.reduce((sum, d) => 
      sum + d.activities.reduce((s, a) => s + a.cost, 0), 0
    );
    updatedItinerary.budgetBreakdown.activitiesEstimated = activitiesEstimated;
    updatedItinerary.budgetBreakdown.totalEstimated = 
      updatedItinerary.budgetBreakdown.flightsEstimated + 
      updatedItinerary.budgetBreakdown.lodgingEstimated + 
      updatedItinerary.budgetBreakdown.foodEstimated + 
      activitiesEstimated;

    await saveItineraryChanges(updatedItinerary);
    setShowAddModal(false);
    setNewActTitle('');
    setNewActDesc('');
    setNewActCost('0');
  };

  const handleDeleteActivity = async (dayNum: number, actId: string) => {
    if (!trip) return;

    const updatedItinerary = { ...trip.itinerary };
    updatedItinerary.days = updatedItinerary.days.map(d => {
      if (d.dayNumber === dayNum) {
        return {
          ...d,
          activities: d.activities.filter(a => a.id !== actId)
        };
      }
      return d;
    });

    const activitiesEstimated = updatedItinerary.days.reduce((sum, d) => 
      sum + d.activities.reduce((s, a) => s + a.cost, 0), 0
    );
    updatedItinerary.budgetBreakdown.activitiesEstimated = activitiesEstimated;
    updatedItinerary.budgetBreakdown.totalEstimated = 
      updatedItinerary.budgetBreakdown.flightsEstimated + 
      updatedItinerary.budgetBreakdown.lodgingEstimated + 
      updatedItinerary.budgetBreakdown.foodEstimated + 
      activitiesEstimated;

    await saveItineraryChanges(updatedItinerary);
  };

  // Delete Day Action
  const handleDeleteDay = async (dayNum: number) => {
    if (!trip) return;
    if (trip.itinerary.days.length <= 1) {
      alert('An itinerary must contain at least 1 day.');
      return;
    }

    const confirmDelete = window.confirm(`Are you sure you want to delete Day ${dayNum}? All activities on this day will be removed.`);
    if (!confirmDelete) return;

    const updatedItinerary = { ...trip.itinerary };
    
    // Filter out the day and shift subsequent day numbers down
    const filteredDays = updatedItinerary.days.filter(d => d.dayNumber !== dayNum);
    updatedItinerary.days = filteredDays.map((d, index) => ({
      ...d,
      dayNumber: index + 1
    }));

    // Recalculate duration & estimates
    const durationDays = updatedItinerary.days.length;
    const activitiesEstimated = updatedItinerary.days.reduce((sum, d) => 
      sum + d.activities.reduce((s, a) => s + a.cost, 0), 0
    );
    
    // Adjust lodging cost estimate based on new duration days
    const dailyLodging = trip.itinerary.budgetBreakdown.lodgingEstimated / trip.durationDays;
    updatedItinerary.budgetBreakdown.lodgingEstimated = Math.round(dailyLodging * durationDays);
    
    // Adjust food cost estimate based on new duration days
    const dailyFood = trip.itinerary.budgetBreakdown.foodEstimated / trip.durationDays;
    updatedItinerary.budgetBreakdown.foodEstimated = Math.round(dailyFood * durationDays);

    updatedItinerary.budgetBreakdown.activitiesEstimated = activitiesEstimated;
    updatedItinerary.budgetBreakdown.totalEstimated = 
      updatedItinerary.budgetBreakdown.flightsEstimated + 
      updatedItinerary.budgetBreakdown.lodgingEstimated + 
      updatedItinerary.budgetBreakdown.foodEstimated + 
      activitiesEstimated;

    await saveItineraryChanges(updatedItinerary);
    setExpandedDays({ 1: true }); // Reset expanded default
  };

  const handleRegenerateDay = async (dayNum: number) => {
    if (!trip) return;
    setRegenLoading(dayNum);
    setError(null);
    try {
      const res = await authFetch(`/api/trips/${trip.id}/regenerate-day`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          dayNumber: dayNum,
          guideline: guidelines[dayNum] || ''
        })
      });
      if (res.ok) {
        const updatedItinerary = await res.json();
        setTrip(prev => prev ? { ...prev, itinerary: updatedItinerary } : null);
        setGuidelines(prev => ({ ...prev, [dayNum]: '' })); // Clear input
      } else {
        setError('Failed to regenerate day.');
      }
    } catch (err) {
      setError('Connection failed during regeneration.');
    } finally {
      setRegenLoading(null);
    }
  };

  const saveItineraryChanges = async (newItinerary: Itinerary) => {
    if (!trip) return;
    try {
      // Mock local update first
      setTrip(prev => prev ? { ...prev, itinerary: newItinerary } : null);

      await authFetch(`/api/trips/${trip.id}/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itinerary: newItinerary })
      });
    } catch (err) {
      console.error('Failed to persist itinerary changes:', err);
    }
  };

  // Persistent Packing checklist checkbox toggle
  const handleChecklistToggle = async (idx: number) => {
    if (!trip) return;
    const updatedItinerary = { ...trip.itinerary };
    updatedItinerary.packingChecklist = updatedItinerary.packingChecklist.map((item, i) => 
      i === idx ? { ...item, packed: !item.packed } : item
    );
    await saveItineraryChanges(updatedItinerary);
  };

  // Voting Actions
  const handleVoteSubmit = async (vote: 'Approve' | 'Reject') => {
    if (!trip || !voterName.trim()) {
      alert('Please enter your name to vote.');
      return;
    }

    try {
      const res = await authFetch(`/api/trips/${trip.id}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voterName, vote })
      });

      if (res.ok) {
        const updatedVotes = await res.json();
        setTrip(prev => prev ? { ...prev, votes: updatedVotes } : null);
        setVoterName('');
        alert('Thank you for voting!');
      } else {
        alert('Failed to submit vote.');
      }
    } catch (err) {
      alert('Connection error.');
    }
  };

  const handleShareLink = () => {
    const publicUrl = `${window.location.origin}/share/${trip?.id}`;
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-full flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="min-h-full bg-slate-50 p-6 flex flex-col justify-center items-center">
        <p className="text-slate-500 font-bold">Trip not found.</p>
        <Link to="/dashboard" className="text-indigo-600 font-semibold mt-4">&larr; Back to Dashboard</Link>
      </div>
    );
  }

  const approvalCount = trip.votes.filter(v => v.vote === 'Approve').length;
  const rejectionCount = trip.votes.filter(v => v.vote === 'Reject').length;

  // Curated price classes
  const hotelList = trip.itinerary.recommendedHotels[hotelClassTab] || [];

  return (
    <div className="min-h-full bg-slate-50 flex flex-col pb-16">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm print:hidden">
        <div className="max-w-md w-full mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center">
            <Link to="/dashboard" className="mr-3 text-slate-500 hover:text-indigo-600 transition">
              <ArrowLeft className="h-6 w-6" />
            </Link>
            <div>
              <h1 className="font-extrabold text-slate-900 text-lg leading-tight">{trip.destination}</h1>
              <p className="text-xs text-slate-400 mt-0.5">{trip.durationDays} days | {trip.budgetTier} Tier</p>
            </div>
          </div>
          
          <div className="flex space-x-2">
            <Link 
              to={`/trip/${trip.id}/expenses`} 
              className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-slate-50 rounded-xl transition"
              title="Expense Tracker"
            >
              <DollarSign className="h-5.5 w-5.5" />
            </Link>
            <Link 
              to={`/trip/${trip.id}/checkout`} 
              className="flex items-center space-x-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3 py-2 rounded-xl shadow-md transition"
            >
              <CreditCard className="h-4 w-4" />
              <span>Book</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="bg-white border-b border-slate-200 sticky top-14 z-10 shadow-sm print:hidden">
        <div className="max-w-md mx-auto px-4 flex justify-between">
          <button
            onClick={() => setActiveTab('itinerary')}
            className={`flex-1 py-3 text-xs font-bold text-center border-b-2 transition ${
              activeTab === 'itinerary' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'
            }`}
          >
            Itinerary
          </button>
          <button
            onClick={() => setActiveTab('hotels')}
            className={`flex-1 py-3 text-xs font-bold text-center border-b-2 transition ${
              activeTab === 'hotels' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'
            }`}
          >
            Hotels
          </button>
          <button
            onClick={() => setActiveTab('packing')}
            className={`flex-1 py-3 text-xs font-bold text-center border-b-2 transition ${
              activeTab === 'packing' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'
            }`}
          >
            Packing
          </button>
          <button
            onClick={() => setActiveTab('share-vote')}
            className={`flex-1 py-3 text-xs font-bold text-center border-b-2 transition ${
              activeTab === 'share-vote' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'
            }`}
          >
            Share & Vote
          </button>
        </div>
      </div>

      {/* Tab Contents */}
      <main className="flex-1 max-w-md w-full mx-auto px-4 py-6">
        
        {/* TAB 1: ITINERARY */}
        {activeTab === 'itinerary' && (
          <div className="space-y-6">
            {error && (
              <div className="bg-red-50 text-red-800 text-xs p-3 rounded-lg border border-red-100 font-medium">
                {error}
              </div>
            )}
            
            <div className="flex justify-between items-center print:hidden">
              <h3 className="font-extrabold text-slate-800 text-base">Timeline</h3>
              <div className="text-xs font-semibold bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full">
                Activities Estimate: {trip.itinerary.budgetBreakdown.activitiesEstimated} {trip.currency}
              </div>
            </div>

            {trip.itinerary.days.map((day) => {
              const isExpanded = expandedDays[day.dayNumber] || false;
              return (
                <div key={day.dayNumber} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                  {/* Collapsible header */}
                  <div 
                    onClick={() => toggleDayCollapse(day.dayNumber)}
                    className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center cursor-pointer select-none"
                  >
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">Day {day.dayNumber}</h4>
                      <p className="text-xs text-slate-500 font-semibold">{day.theme}</p>
                    </div>
                    <div className="flex items-center space-x-2 print:hidden" onClick={(e) => e.stopPropagation()}>
                      {/* Delete Day action */}
                      <button
                        onClick={() => handleDeleteDay(day.dayNumber)}
                        className="p-1.5 hover:bg-red-50 text-slate-300 hover:text-red-600 rounded-lg transition"
                        title="Delete this entire day"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>

                      {isExpanded ? <ChevronUp className="h-5 w-5 text-slate-400" /> : <ChevronDown className="h-5 w-5 text-slate-400" />}
                    </div>
                  </div>

                  {/* Day Activities */}
                  {isExpanded && (
                    <div className="p-4 space-y-4">
                      
                      {/* Day Regeneration guidelines box */}
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60 mb-2 flex flex-col space-y-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
                          <Edit2 className="h-3.5 w-3.5 text-slate-400" />
                          <span>AI Custom Guidelines</span>
                        </span>
                        <div className="flex space-x-2">
                          <input
                            type="text"
                            placeholder="e.g. make this day more relaxed..."
                            value={guidelines[day.dayNumber] || ''}
                            onChange={(e) => setGuidelines(prev => ({ ...prev, [day.dayNumber]: e.target.value }))}
                            className="flex-1 px-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                          <button
                            onClick={() => handleRegenerateDay(day.dayNumber)}
                            disabled={regenLoading === day.dayNumber}
                            className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold px-3.5 py-1.5 rounded-lg text-xs transition flex items-center space-x-1.5"
                          >
                            <RefreshCw className={`h-3.5 w-3.5 ${regenLoading === day.dayNumber ? 'animate-spin' : ''}`} />
                            <span>Regen</span>
                          </button>
                        </div>
                      </div>

                      {day.activities.length === 0 ? (
                        <p className="text-slate-400 text-xs italic">No activities planned.</p>
                      ) : (
                        day.activities.map((act) => (
                          <div key={act.id} className="relative pl-4 border-l-2 border-indigo-200 pb-2">
                            <div className="absolute -left-[6px] top-1.5 h-2.5 w-2.5 bg-indigo-500 rounded-full"></div>
                            
                            <div className="flex justify-between items-start">
                              <div>
                                <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full uppercase tracking-wider">{act.time}</span>
                                <h5 className="font-bold text-slate-900 text-sm mt-1">{act.title}</h5>
                                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{act.description}</p>
                              </div>
                              <div className="flex items-center space-x-2 flex-shrink-0 ml-4 print:hidden">
                                <button
                                  onClick={() => handleDeleteActivity(day.dayNumber, act.id)}
                                  className="p-1 hover:bg-red-50 text-slate-300 hover:text-red-500 rounded-lg transition"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>

                            <div className="mt-2 flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-800">
                                {act.cost} {act.currency}
                              </span>
                            </div>
                          </div>
                        ))
                      )}

                      <button
                        onClick={() => {
                          setTargetDayForAdd(day.dayNumber);
                          setShowAddModal(true);
                        }}
                        className="w-full mt-2 py-2 border border-dashed border-slate-300 hover:border-indigo-500 rounded-xl text-xs font-bold text-slate-500 hover:text-indigo-600 flex items-center justify-center space-x-1 transition print:hidden"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Add Activity</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 2: HOTELS (Grouped into Budget, Mid, Luxury tabs) */}
        {activeTab === 'hotels' && (
          <div className="space-y-6">
            <h3 className="font-extrabold text-slate-800 text-base">Curated Hotels</h3>
            
            {/* Price Category Tabs */}
            <div className="flex bg-slate-100 p-1.5 rounded-xl border border-slate-200">
              <button
                onClick={() => setHotelClassTab('budget')}
                className={`flex-1 text-center py-2 text-xs font-bold rounded-lg transition ${
                  hotelClassTab === 'budget' ? 'bg-white shadow-xs text-indigo-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Budget
              </button>
              <button
                onClick={() => setHotelClassTab('midRange')}
                className={`flex-1 text-center py-2 text-xs font-bold rounded-lg transition ${
                  hotelClassTab === 'midRange' ? 'bg-white shadow-xs text-indigo-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Mid Range
              </button>
              <button
                onClick={() => setHotelClassTab('luxury')}
                className={`flex-1 text-center py-2 text-xs font-bold rounded-lg transition ${
                  hotelClassTab === 'luxury' ? 'bg-white shadow-xs text-indigo-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Luxury
              </button>
            </div>

            <div className="space-y-4">
              {hotelList.length === 0 ? (
                <p className="text-slate-400 text-xs italic text-center py-6">No suggestions generated for this tier.</p>
              ) : (
                hotelList.map((hotel, idx) => (
                  <div key={idx} className="bg-white p-5 border border-slate-100 rounded-2xl shadow-sm">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center space-x-2">
                        <HotelIcon className="h-5 w-5 text-indigo-600" />
                        <h4 className="font-extrabold text-slate-900 text-sm">{hotel.name}</h4>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-indigo-600 text-sm">
                          {hotel.pricePerNight} {trip.currency}
                        </span>
                        <p className="text-[9px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">per night</p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 mt-2 leading-relaxed">{hotel.description}</p>
                    
                    {/* Trade-off statement */}
                    <div className="mt-4 bg-slate-50 p-3 rounded-xl border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Trade-off Choice</p>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed italic">{hotel.whyChooseThis}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* AI Decision Rationale panel */}
            <div className="bg-indigo-950 text-indigo-100 p-5 rounded-2xl shadow-md">
              <h4 className="font-bold text-sm tracking-wide uppercase text-indigo-300">Decision Reasoning</h4>
              <p className="text-xs mt-2.5 leading-relaxed font-light">{trip.itinerary.tradeOffs}</p>
            </div>
          </div>
        )}

        {/* TAB 3: PACKING CHECKLIST (Checked items persisted in database) */}
        {activeTab === 'packing' && (
          <div className="space-y-6">
            <div className="bg-white p-5 border border-slate-100 rounded-2xl shadow-sm">
              <h3 className="font-extrabold text-slate-800 text-sm mb-4">Checklist Items</h3>
              <div className="space-y-3">
                {trip.itinerary.packingChecklist.map((pack, idx) => {
                  const isChecked = pack.packed || false;
                  return (
                    <label 
                      key={idx} 
                      className={`flex items-center space-x-3 p-2.5 rounded-xl cursor-pointer select-none transition ${
                        isChecked ? 'bg-slate-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleChecklistToggle(idx)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4.5 w-4.5"
                      />
                      <div className="flex-1 flex justify-between items-center">
                        <span className={`text-xs ${isChecked ? 'line-through text-slate-400 font-medium' : 'text-slate-800 font-semibold'}`}>
                          {pack.item}
                        </span>
                        <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          pack.category === 'essential' 
                            ? 'bg-red-50 text-red-600 border border-red-100'
                            : pack.category === 'seasonal'
                            ? 'bg-sky-50 text-sky-600 border border-sky-100'
                            : 'bg-slate-100 text-slate-600'
                        }`}>
                          {pack.category}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: SHARE & VOTE */}
        {activeTab === 'share-vote' && (
          <div className="space-y-6">
            {/* Sharing Link panel */}
            <div className="bg-white p-5 border border-slate-100 rounded-2xl shadow-sm">
              <h3 className="font-extrabold text-slate-800 text-sm mb-2">Share Travel Plan</h3>
              <p className="text-xs text-slate-500 leading-relaxed mb-4">Export your itinerary to share with family or view offline.</p>
              
              <div className="flex space-x-3">
                <button
                  onClick={handleShareLink}
                  className="flex-1 flex items-center justify-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold py-3 px-4 rounded-xl transition"
                >
                  <Share2 className="h-4 w-4 text-slate-500" />
                  <span>{copied ? 'Copied!' : 'Copy Share Link'}</span>
                </button>
                
                <button
                  onClick={() => window.print()}
                  className="flex-1 flex items-center justify-center space-x-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-100 text-xs font-bold py-3 px-4 rounded-xl transition"
                >
                  <Printer className="h-4 w-4" />
                  <span>Print / PDF</span>
                </button>
              </div>
            </div>

            {/* Group Voting Component (Requires travelers > 1) */}
            {trip.travelers > 1 ? (
              <div className="bg-white p-5 border border-slate-100 rounded-2xl shadow-sm">
                <h3 className="font-extrabold text-slate-800 text-sm mb-1 flex items-center space-x-1.5">
                  <Users className="h-4 w-4 text-slate-500" />
                  <span>Group Voting ({trip.travelers} Travelers)</span>
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed mb-4">
                  Register traveler votes to finalize agreement on this itinerary.
                </p>

                {/* Vote stats */}
                <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl mb-6">
                  <div className="text-center border-r border-slate-200">
                    <span className="block text-xl font-black text-green-600">{approvalCount}</span>
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Approvals</span>
                  </div>
                  <div className="text-center">
                    <span className="block text-xl font-black text-red-500">{rejectionCount}</span>
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Rejections</span>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Traveler Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Sarah"
                      value={voterName}
                      onChange={(e) => setVoterName(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>
                  
                  <div className="flex space-x-2 pt-1">
                    <button
                      onClick={() => handleVoteSubmit('Approve')}
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-2.5 rounded-xl text-xs transition flex items-center justify-center space-x-1"
                    >
                      <Check className="h-4 w-4" />
                      <span>Approve</span>
                    </button>
                    
                    <button
                      onClick={() => handleVoteSubmit('Reject')}
                      className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-2.5 rounded-xl text-xs transition flex items-center justify-center space-x-1"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>

                {/* Past Votes Log */}
                {trip.votes.length > 0 && (
                  <div className="mt-6 pt-4 border-t border-slate-100">
                    <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2.5">Activity Log</h4>
                    <div className="space-y-2 max-h-32 overflow-y-auto pr-1">
                      {trip.votes.map((v) => (
                        <div key={v.id} className="flex justify-between items-center text-xs p-2 bg-slate-50 border border-slate-100 rounded-lg">
                          <span className="font-semibold text-slate-700">{v.voterName}</span>
                          <span className={`font-bold text-[9px] uppercase px-2 py-0.5 rounded-full ${
                            v.vote === 'Approve' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {v.vote}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-slate-100 p-5 rounded-2xl text-center">
                <p className="text-xs text-slate-500 font-semibold leading-relaxed">
                  Group voting is disabled for single travelers. Add more travelers during creation to trigger voting.
                </p>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Add Activity Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100">
              <h3 className="font-bold text-slate-800 text-sm">Add Activity for Day {targetDayForAdd}</h3>
            </div>
            
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Time</label>
                <input
                  type="text"
                  placeholder="e.g. 09:00 AM"
                  value={newActTime}
                  onChange={(e) => setNewActTime(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Title *</label>
                <input
                  type="text"
                  placeholder="Activity Title"
                  value={newActTitle}
                  onChange={(e) => setNewActTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Description</label>
                <textarea
                  placeholder="Activity details..."
                  value={newActDesc}
                  onChange={(e) => setNewActDesc(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs resize-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Cost ({trip.currency})</label>
                <input
                  type="number"
                  placeholder="Cost"
                  value={newActCost}
                  onChange={(e) => setNewActCost(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="p-5 border-t border-slate-100 flex space-x-2 bg-slate-50">
              <button
                onClick={() => setShowAddModal(false)}
                className="flex-1 bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 font-bold py-2.5 rounded-xl text-xs transition"
              >
                Cancel
              </button>
              <button
                onClick={handleAddActivity}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl text-xs transition"
              >
                Add to Day
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
