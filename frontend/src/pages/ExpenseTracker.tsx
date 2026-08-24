import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { ArrowLeft, DollarSign, Wallet, FileText, CheckCircle } from 'lucide-react';

interface Purchase {
  id: string;
  description: string;
  category: string;
  amount: number;
  currency: string;
  confirmationNum: string | null;
  isManual: boolean;
  createdAt: string;
}

interface ExpenseSummary {
  tripId: string;
  currency: string;
  estimates: Record<string, number>;
  actuals: Record<string, number>;
  purchases: Purchase[];
}

export default function ExpenseTracker() {
  const { id: tripId } = useParams<{ id: string }>();
  const { authFetch } = useAuth();

  const [summary, setSummary] = useState<ExpenseSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [logging, setLogging] = useState(false);

  // Form states
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Food');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().substring(0, 10));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchExpenseSummary();
  }, [tripId]);

  const fetchExpenseSummary = async () => {
    try {
      const res = await authFetch(`/api/expenses/${tripId}/summary`);
      if (res.ok) {
        const data = await res.json();
        setSummary(data);
      }
    } catch (err) {
      console.error('Failed to load expense summary:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || !amount) {
      setError('Description and amount are required.');
      return;
    }

    setLogging(true);
    setError(null);

    try {
      const res = await authFetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tripId,
          description,
          category,
          amount,
          date
        })
      });

      if (res.ok) {
        setDescription('');
        setAmount('');
        setDate(new Date().toISOString().substring(0, 10));
        await fetchExpenseSummary();
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to log expense.');
      }
    } catch (err) {
      setError('Connection error.');
    } finally {
      setLogging(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-full flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="min-h-full p-6 text-center text-slate-500">
        <p>Could not load expense logs.</p>
        <Link to={`/trip/${tripId}`} className="text-indigo-600 font-bold mt-4 block">&larr; Back</Link>
      </div>
    );
  }

  const categories = ['Flight', 'Hotel', 'Activity', 'Food', 'Other'];

  return (
    <div className="min-h-full bg-slate-50 flex flex-col pb-16">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 py-4 px-4 sticky top-0 z-10 shadow-sm flex items-center">
        <Link to={`/trip/${tripId}`} className="mr-3 text-slate-500 hover:text-indigo-600 transition">
          <ArrowLeft className="h-6 w-6" />
        </Link>
        <h1 className="font-extrabold text-slate-900 text-lg">Expense Tracker & History</h1>
      </header>

      <main className="flex-1 max-w-md w-full mx-auto px-4 py-8 space-y-6">
        
        {/* Overall Spend Summary Card */}
        <div className="bg-gradient-to-r from-indigo-900 to-indigo-950 text-white rounded-2xl p-5 shadow-md flex justify-between items-center">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">Total Actual Spend</p>
            <h2 className="text-3xl font-black mt-1">
              {summary.actuals.Total} {summary.currency}
            </h2>
          </div>
          <div className="bg-indigo-800 p-3.5 rounded-full border border-indigo-700">
            <Wallet className="h-6 w-6 text-indigo-300" />
          </div>
        </div>

        {/* Spend Category Comparison Bars */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 space-y-4">
          <h3 className="font-extrabold text-slate-800 text-sm mb-2 uppercase tracking-wide">Category Comparison</h3>
          
          <div className="space-y-4">
            {categories.map(cat => {
              const estimate = summary.estimates[cat] || 0;
              const actual = summary.actuals[cat] || 0;
              
              const maxVal = Math.max(estimate, actual, 100);
              const estimatePct = (estimate / maxVal) * 100;
              const actualPct = (actual / maxVal) * 100;

              const isOver = actual > estimate && estimate > 0;

              return (
                <div key={cat} className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-700">{cat}</span>
                    <span className={`font-semibold ${isOver ? 'text-rose-600 font-extrabold' : 'text-slate-500'}`}>
                      {actual} / {estimate || '—'} {summary.currency}
                    </span>
                  </div>
                  
                  <div className="space-y-1">
                    {/* Estimate Bar */}
                    {estimate > 0 && (
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-slate-300 rounded-full" 
                          style={{ width: `${estimatePct}%` }}
                          title="Estimated planned budget"
                        ></div>
                      </div>
                    )}
                    {/* Actual Bar */}
                    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all ${isOver ? 'bg-rose-500' : 'bg-indigo-600'}`} 
                        style={{ width: `${actualPct}%` }}
                        title="Actual recorded spend"
                      ></div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Log Manual Expense Form */}
        <div className="bg-white p-5 border border-slate-100 rounded-2xl shadow-sm">
          <h3 className="font-extrabold text-slate-800 text-sm mb-4 uppercase tracking-wide">Log New Purchase</h3>
          
          {error && (
            <div className="mb-4 bg-red-50 text-red-800 text-xs p-3 rounded-lg border border-red-100">
              {error}
            </div>
          )}

          <form onSubmit={handleAddExpense} className="space-y-4">
            <div className="flex space-x-3">
              <div className="flex-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none"
                >
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div className="flex-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Amount</label>
                <input
                  type="number"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Description</label>
              <input
                type="text"
                placeholder="e.g. Souvenirs or Beachside Dinner"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Transaction Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-slate-50 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={logging}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl text-xs transition"
            >
              {logging ? 'Logging...' : 'Log Purchase'}
            </button>
          </form>
        </div>

        {/* Purchase History list */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <h3 className="font-extrabold text-slate-800 text-sm mb-4 uppercase tracking-wide">Purchase History</h3>
          
          {summary.purchases.length === 0 ? (
            <p className="text-slate-400 text-xs italic text-center py-6">No purchases logged yet.</p>
          ) : (
            <div className="space-y-3">
              {summary.purchases.map((pur) => (
                <div key={pur.id} className="flex justify-between items-start p-3 bg-slate-50 border border-slate-100 rounded-xl">
                  <div className="flex items-start space-x-3">
                    <div className="bg-white p-2 rounded-xl border border-slate-200 mt-0.5">
                      {pur.isManual ? (
                        <FileText className="h-4.5 w-4.5 text-slate-500" />
                      ) : (
                        <CheckCircle className="h-4.5 w-4.5 text-green-600" />
                      )}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs">{pur.description}</h4>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className="text-[9px] font-extrabold uppercase bg-slate-200/80 text-slate-600 px-1.5 py-0.5 rounded-md">
                          {pur.category}
                        </span>
                        {!pur.isManual && pur.confirmationNum && (
                          <span className="text-[8px] font-black uppercase text-indigo-700 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded-md select-all">
                            Receipt: {pur.confirmationNum}
                          </span>
                        )}
                        <span className="text-[8px] text-slate-400 font-semibold">
                          {new Date(pur.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="font-black text-slate-800 text-xs">
                    {pur.amount} {pur.currency}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
