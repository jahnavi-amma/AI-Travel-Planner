import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { useTranslation } from '../hooks/useTranslation.js';
import { ArrowLeft, Compass, Check } from 'lucide-react';

export default function TripForm() {
  const { authFetch } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [destination, setDestination] = useState('');
  const [durationDays, setDurationDays] = useState('');
  const [budgetTier, setBudgetTier] = useState<'Budget' | 'Mid Range' | 'Luxury'>('Mid Range');
  const [currency, setCurrency] = useState('USD');
  const [travelers, setTravelers] = useState('1');
  const [interests, setInterests] = useState<string[]>([]);
  
  // Validation inline errors
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const interestOptions = ['Adventure', 'Culture', 'Food', 'Relaxing', 'Nature', 'Shopping'];

  const toggleInterest = (interest: string) => {
    setInterests(prev => 
      prev.includes(interest)
        ? prev.filter(i => i !== interest)
        : [...prev, interest]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setServerError(null);

    // Strict Client Validation
    const validationErrors: Record<string, string> = {};
    if (!destination.trim()) {
      validationErrors.destination = 'Destination is required.';
    }
    if (!durationDays || parseInt(durationDays) <= 0) {
      validationErrors.durationDays = 'Please enter a valid number of days (min 1).';
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);
    try {
      const res = await authFetch('/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destination,
          durationDays,
          budgetTier,
          currency,
          travelers,
          interests
        })
      });

      const data = await res.json();
      if (res.ok) {
        navigate(`/trip/${data.id}`);
      } else {
        if (data.errors) {
          setErrors(data.errors);
        } else {
          setServerError(data.error || 'Failed to generate itinerary. Please try again.');
        }
      }
    } catch (err) {
      setServerError('Connection to backend failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-full flex flex-col justify-center items-center bg-indigo-900 text-white px-6">
        <div className="relative flex flex-col items-center">
          {/* Compass Animation */}
          <div className="animate-spin duration-1000 p-4 bg-indigo-800 rounded-full border border-indigo-700 mb-6">
            <Compass className="h-16 w-16 text-indigo-400" />
          </div>
          <h2 className="text-2xl font-bold tracking-wide animate-pulse">
            {t('generating')}
          </h2>
          <p className="text-indigo-300 text-sm mt-3 max-w-xs text-center leading-relaxed">
            Analyzing destination climates, checking price tiers, and compiling travel itineraries...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 py-4 px-4 sticky top-0 z-10 shadow-sm flex items-center">
        <Link to="/dashboard" className="mr-3 text-slate-500 hover:text-indigo-600 transition">
          <ArrowLeft className="h-6 w-6" />
        </Link>
        <h1 className="font-extrabold text-slate-900 text-lg">Plan Your Adventure</h1>
      </header>

      <main className="flex-1 max-w-md w-full mx-auto px-4 py-8">
        <div className="bg-white p-6 shadow-sm border border-slate-100 rounded-2xl">
          {serverError && (
            <div className="mb-6 bg-red-50 text-red-800 text-sm p-4 rounded-xl border border-red-100 font-medium">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Destination */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Where do you want to go? *
              </label>
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g. Paris, Tokyo, Iceland"
                className={`w-full px-3.5 py-2.5 border rounded-xl shadow-sm text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  errors.destination ? 'border-red-500 bg-red-50' : 'border-slate-300'
                }`}
              />
              {errors.destination && (
                <p className="mt-1.5 text-xs text-red-600 font-semibold">{errors.destination}</p>
              )}
            </div>

            {/* Duration */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                How many days? *
              </label>
              <input
                type="number"
                min={1}
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                placeholder="e.g. 5"
                className={`w-full px-3.5 py-2.5 border rounded-xl shadow-sm text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  errors.durationDays ? 'border-red-500 bg-red-50' : 'border-slate-300'
                }`}
              />
              {errors.durationDays && (
                <p className="mt-1.5 text-xs text-red-600 font-semibold">{errors.durationDays}</p>
              )}
            </div>

            {/* Budget Tier */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Budget Price Tier
              </label>
              <select
                value={budgetTier}
                onChange={(e) => setBudgetTier(e.target.value as any)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl shadow-sm text-sm bg-white focus:outline-none"
              >
                <option value="Budget">Budget Stay (Hostels, local transit)</option>
                <option value="Mid Range">Mid Range (Central hotels, standard dining)</option>
                <option value="Luxury">Luxury (Resorts, premium tours, fine dining)</option>
              </select>
            </div>

            {/* Currency & Travelers */}
            <div className="flex space-x-4">
              <div className="flex-1">
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl shadow-sm text-sm bg-white focus:outline-none"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>

              <div className="flex-1">
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Travelers
                </label>
                <input
                  type="number"
                  min={1}
                  value={travelers}
                  onChange={(e) => setTravelers(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl shadow-sm text-sm focus:outline-none focus:ring-2"
                />
              </div>
            </div>

            {/* Interests checklist */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Travel Style / Interests
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {interestOptions.map(option => {
                  const isSelected = interests.includes(option);
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => toggleInterest(option)}
                      className={`flex items-center justify-between px-3.5 py-2.5 border text-xs font-semibold rounded-xl transition ${
                        isSelected 
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700' 
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span>{option}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 text-indigo-600 flex-shrink-0 ml-1.5" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 px-4 rounded-xl shadow-md transition"
              >
                Generate Itinerary
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
