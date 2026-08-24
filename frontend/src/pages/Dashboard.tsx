import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { useTranslation } from '../hooks/useTranslation.js';
import { Plane, Plus, LogOut, Globe, Fingerprint, Calendar, Users, AlertCircle } from 'lucide-react';

interface Trip {
  id: string;
  destination: string;
  durationDays: number;
  budgetTier: string;
  currency: string;
  travelers: number;
  status: string;
  createdAt: string;
}

export default function Dashboard() {
  const { user, logout, registerMockPasskey, authFetch } = useAuth();
  const { t, locale, changeLanguage } = useTranslation();
  const navigate = useNavigate();

  const [trips, setTrips] = useState<Trip[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTrips();
  }, []);

  const fetchTrips = async () => {
    try {
      const res = await authFetch('/api/trips');
      if (res.ok) {
        const data = await res.json();
        setTrips(data);
      } else {
        setError('Failed to fetch trips. Please log in again.');
      }
    } catch (err) {
      setError('Connection to backend failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterPasskey = async () => {
    setError(null);
    setMessage(null);
    try {
      const msg = await registerMockPasskey();
      setMessage(msg);
    } catch (err: any) {
      setError(err.message || 'Passkey registration failed.');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-full flex flex-col bg-slate-50">
      {/* Navbar */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-2">
              <Plane className="h-6 w-6 text-indigo-600 rotate-45" />
              <span className="font-bold text-lg text-indigo-950">Agriverse Travel</span>
            </div>
            
            <div className="flex items-center space-x-4">
              <button
                onClick={() => changeLanguage(locale === 'en' ? 'es' : 'en')}
                className="flex items-center space-x-1 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1.5 rounded-full font-semibold transition"
              >
                <Globe className="h-3.5 w-3.5" />
                <span className="uppercase">{locale === 'en' ? 'ES' : 'EN'}</span>
              </button>

              <button
                onClick={handleLogout}
                className="text-slate-500 hover:text-red-600 transition p-1.5 rounded-full hover:bg-red-50"
                title={t('logout')}
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Dashboard body */}
      <main className="flex-1 max-w-md w-full mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 mb-6">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Hi, {user?.username || 'Traveler'}!
              </h2>
              <p className="text-sm text-slate-500 mt-1">Ready for your next adventure?</p>
            </div>
            <button
              onClick={handleRegisterPasskey}
              className="flex items-center space-x-1.5 text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-100 font-semibold px-3 py-2 rounded-xl transition"
              title="Mocks WebAuthn biometrics setup for password-less bypass logins"
            >
              <Fingerprint className="h-4 w-4" />
              <span>Setup Passkey</span>
            </button>
          </div>

          {message && (
            <div className="mt-4 bg-green-50 text-green-800 text-xs p-3 rounded-lg border border-green-100 font-medium">
              {message}
            </div>
          )}

          {error && (
            <div className="mt-4 bg-red-50 text-red-800 text-xs p-3 rounded-lg border border-red-100 flex items-start space-x-1.5">
              <AlertCircle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="mb-8">
          <Link
            to="/plan-trip"
            className="w-full flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 px-4 rounded-2xl shadow-lg shadow-indigo-100 transition duration-200"
          >
            <Plus className="h-5 w-5" />
            <span>{t('planNewTrip')}</span>
          </Link>
        </div>

        {/* Trips History List */}
        <div>
          <h3 className="font-bold text-slate-800 text-base mb-4 uppercase tracking-wider">
            Your Travel Plans
          </h3>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
              <p className="text-sm text-slate-500">Loading your plans...</p>
            </div>
          ) : trips.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-dashed border-slate-300">
              <p className="text-slate-500 text-sm">No trips planned yet.</p>
              <p className="text-slate-400 text-xs mt-1">Start by adding a destination above!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {trips.map((trip) => (
                <div
                  key={trip.id}
                  className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden hover:border-indigo-200 transition"
                >
                  <div className="p-5">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-extrabold text-slate-900 text-lg leading-tight">
                          {trip.destination}
                        </h4>
                        <p className="text-xs text-slate-400 mt-1">
                          Created {new Date(trip.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                        trip.status === 'Booked' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-indigo-50 text-indigo-700'
                      }`}>
                        {trip.status}
                      </span>
                    </div>

                    <div className="flex items-center space-x-6 mt-4 text-sm text-slate-600">
                      <div className="flex items-center space-x-1.5">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        <span>{trip.durationDays} days</span>
                      </div>
                      <div className="flex items-center space-x-1.5">
                        <Users className="h-4 w-4 text-slate-400" />
                        <span>{trip.travelers} traveler{trip.travelers > 1 ? 's' : ''}</span>
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex justify-between items-center">
                      <div className="text-sm">
                        <span className="text-slate-400">Budget: </span>
                        <span className="font-bold text-slate-800">
                          {trip.budgetTier}
                        </span>
                      </div>
                      <Link
                        to={`/trip/${trip.id}`}
                        className="text-sm font-bold text-indigo-600 hover:text-indigo-800 transition"
                      >
                        View Itinerary &rarr;
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
