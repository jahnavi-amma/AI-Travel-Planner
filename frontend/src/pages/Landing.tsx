import { Link } from 'react-router-dom';
import { useTranslation } from '../hooks/useTranslation.js';
import { 
  Globe, Plane, Calendar, Edit2, Hotel, CheckSquare, BarChart2, ShieldAlert 
} from 'lucide-react';

export default function Landing() {
  const { locale, changeLanguage } = useTranslation();

  const features = [
    {
      title: "AI Itinerary Generator",
      description: "Input destination, duration, budget tier, and interests. AI compiles a custom, structured day-by-day plan instantly.",
      icon: <Calendar className="h-6 w-6 text-indigo-600" />
    },
    {
      title: "Dynamic Editing",
      description: "Easily customize your schedule: add custom activities, delete plans, or regenerate a specific day with custom prompt guidelines.",
      icon: <Edit2 className="h-6 w-6 text-indigo-600" />
    },
    {
      title: "Hotel Suggestions",
      description: "Explore curated lodging recommendations grouped by price class: Budget, Mid Range, and Luxury, matching your destination.",
      icon: <Hotel className="h-6 w-6 text-indigo-600" />
    },
    {
      title: "Interactive Packing List",
      description: "Get auto-generated checklists based on destination climate weather and stated interests, checkable and persisted.",
      icon: <CheckSquare className="h-6 w-6 text-indigo-600" />
    },
    {
      title: "Expense Tracking",
      description: "Log your actual trip spending in real time. Compare estimates vs. actuals with side-by-side category progress bars.",
      icon: <BarChart2 className="h-6 w-6 text-indigo-600" />
    },
    {
      title: "Strict Isolation & Security",
      description: "Rest secure with enforced jwt session tokens. All itineraries, checklists, and manual expense history are strictly isolated per user.",
      icon: <ShieldAlert className="h-6 w-6 text-indigo-600" />
    }
  ];

  return (
    <div className="min-h-full flex flex-col justify-between bg-slate-50 text-slate-900 px-6 py-8">
      {/* Header */}
      <header className="flex justify-between items-center w-full max-w-4xl mx-auto border-b border-slate-100 pb-4">
        <div className="flex items-center space-x-2">
          <Plane className="h-6 w-6 text-indigo-600 rotate-45" />
          <span className="font-extrabold text-xl tracking-tight text-indigo-950">Agriverse Travel</span>
        </div>
        <button
          onClick={() => changeLanguage(locale === 'en' ? 'es' : 'en')}
          className="flex items-center space-x-1.5 text-xs bg-white hover:bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-full shadow-2xs font-bold transition"
        >
          <Globe className="h-4 w-4 text-slate-500" />
          <span className="uppercase">{locale === 'en' ? 'ES' : 'EN'}</span>
        </button>
      </header>

      {/* Hero content */}
      <main className="flex-1 flex flex-col items-center max-w-4xl mx-auto my-14 space-y-12">
        <div className="text-center space-y-6">
          <span className="inline-flex items-center rounded-full bg-indigo-50 border border-indigo-100 px-4 py-1 text-xs font-bold text-indigo-700 tracking-wide uppercase">
            Next Generation AI Travel Companion
          </span>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-slate-900 max-w-2xl mx-auto leading-tight">
            Plan your next adventure, powered by AI
          </h1>
          <p className="text-base sm:text-lg text-slate-500 max-w-2xl mx-auto leading-relaxed">
            Get structured day-by-day travel itineraries, cost estimates, hotel recommendations, packing checklists, and track your actual trip spending — all in one secure dashboard.
          </p>

          <div className="flex flex-col sm:flex-row justify-center items-center gap-4 pt-4">
            <Link
              to="/signup"
              className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 px-8 rounded-xl shadow-lg transition duration-200 text-center"
            >
              Get Started (Free)
            </Link>
            <Link
              to="/login"
              className="w-full sm:w-auto bg-white hover:bg-slate-50 text-indigo-600 border border-indigo-200 font-bold py-3.5 px-8 rounded-xl shadow-sm transition duration-200 text-center"
            >
              Sign In
            </Link>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="w-full space-y-8 pt-8 border-t border-slate-200">
          <h2 className="text-2xl font-black text-center text-slate-900">
            Engineered For Modern Travelers
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feat, index) => (
              <div key={index} className="bg-white p-6 border border-slate-100 rounded-2xl shadow-xs space-y-4 hover:border-indigo-200 transition">
                <div className="p-3 bg-indigo-50/50 w-fit rounded-xl border border-indigo-50">
                  {feat.icon}
                </div>
                <h3 className="font-extrabold text-slate-900 text-base">{feat.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{feat.description}</p>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center text-xs text-slate-400 w-full max-w-4xl mx-auto border-t border-slate-100 pt-8 mt-12">
        &copy; {new Date().getFullYear()} Agriverse Travel AI. All rights reserved.
      </footer>
    </div>
  );
}
