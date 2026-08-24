import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { useTranslation } from '../hooks/useTranslation.js';
import { Plane, AlertCircle, ShieldAlert, Fingerprint } from 'lucide-react';

export default function Login() {
  const { login, verifyMfa, loginMockPasskey } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // MFA states
  const [mfaRequired, setMfaRequired] = useState(false);
  const [userIdForMfa, setUserIdForMfa] = useState('');
  const [otpCode, setOtpCode] = useState('');

  // Passkey Login Mode
  const [passkeyMode, setPasskeyMode] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      const result = await login(usernameOrEmail, password);
      if (result.mfaRequired) {
        setMfaRequired(true);
        setUserIdForMfa(result.userId);
        setMessage(result.message);
      } else {
        // Fallback or Direct login if MFA disabled
        navigate('/dashboard');
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await verifyMfa(userIdForMfa, otpCode);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Invalid OTP code.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasskeyLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      await loginMockPasskey(usernameOrEmail);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Passkey authentication failed. Ensure you have registered a passkey on this browser profile first.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-full flex flex-col justify-center bg-slate-50 px-6 py-12">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center items-center space-x-2">
          <Plane className="h-8 w-8 text-indigo-600 rotate-45" />
          <span className="font-extrabold text-2xl tracking-tight text-indigo-950">Agriverse Travel</span>
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-slate-900 font-sans">
          {mfaRequired ? 'Multi-Factor Verification' : t('welcomeBack')}
        </h2>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-xl shadow-slate-100 rounded-2xl border border-slate-100 sm:px-10">
          {error && (
            <div className="mb-4 bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg flex items-start space-x-2">
              <AlertCircle className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-red-700 font-medium">{error}</p>
            </div>
          )}

          {message && (
            <div className="mb-4 bg-indigo-50 border-l-4 border-indigo-500 p-4 rounded-r-lg flex items-start space-x-2">
              <ShieldAlert className="h-5 w-5 text-indigo-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-indigo-950 font-medium">
                <p>{message}</p>
                <p className="mt-1 text-xs text-indigo-700 italic font-normal">
                  💡 Hint: Look at your Node/Express terminal outputs to retrieve the printed 6-digit OTP code.
                </p>
              </div>
            </div>
          )}

          {/* MFA OTP Verification Form */}
          {mfaRequired ? (
            <form className="space-y-6" onSubmit={handleMfaSubmit}>
              <div>
                <label htmlFor="otpCode" className="block text-sm font-semibold text-slate-700">
                  Verification Code (OTP)
                </label>
                <div className="mt-1">
                  <input
                    id="otpCode"
                    name="otpCode"
                    type="text"
                    pattern="[0-9]*"
                    maxLength={6}
                    required
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    className="appearance-none block w-full px-3.5 py-2.5 border border-slate-300 rounded-xl shadow-sm text-center text-lg font-bold tracking-widest focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-md text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400"
                >
                  {loading ? 'Verifying...' : 'Verify & Sign In'}
                </button>
              </div>
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setMfaRequired(false);
                    setError(null);
                    setMessage(null);
                  }}
                  className="text-sm font-semibold text-slate-500 hover:text-slate-700"
                >
                  Cancel and go back
                </button>
              </div>
            </form>
          ) : passkeyMode ? (
            /* Passkey authentication form */
            <form className="space-y-6" onSubmit={handlePasskeyLogin}>
              <div className="bg-indigo-50 p-3.5 rounded-xl border border-indigo-100 flex items-start space-x-3 mb-2">
                <Fingerprint className="h-6 w-6 text-indigo-600 flex-shrink-0" />
                <p className="text-xs text-indigo-800 leading-relaxed">
                  Sign in using your biometric passkey. Make sure you previously set up a Passkey from the user dashboard after logging in manually.
                </p>
              </div>
              <div>
                <label htmlFor="passkeyUser" className="block text-sm font-semibold text-slate-700">
                  {t('username')} or {t('email')}
                </label>
                <div className="mt-1">
                  <input
                    id="passkeyUser"
                    name="passkeyUser"
                    type="text"
                    required
                    placeholder="Enter your username/email"
                    value={usernameOrEmail}
                    onChange={(e) => setUsernameOrEmail(e.target.value)}
                    className="appearance-none block w-full px-3.5 py-2.5 border border-slate-300 rounded-xl shadow-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
              <div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-md text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700"
                >
                  {loading ? 'Authenticating...' : 'Authenticate with Passkey'}
                </button>
              </div>
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setPasskeyMode(false);
                    setError(null);
                  }}
                  className="text-sm font-semibold text-indigo-600 hover:text-indigo-500"
                >
                  Sign in with password + OTP instead
                </button>
              </div>
            </form>
          ) : (
            /* Standard Password Form */
            <form className="space-y-6" onSubmit={handlePasswordSubmit}>
              <div>
                <label htmlFor="usernameOrEmail" className="block text-sm font-semibold text-slate-700">
                  {t('username')} / {t('email')}
                </label>
                <div className="mt-1">
                  <input
                    id="usernameOrEmail"
                    name="usernameOrEmail"
                    type="text"
                    required
                    value={usernameOrEmail}
                    onChange={(e) => setUsernameOrEmail(e.target.value)}
                    className="appearance-none block w-full px-3.5 py-2.5 border border-slate-300 rounded-xl shadow-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-semibold text-slate-700">
                  {t('password')}
                </label>
                <div className="mt-1">
                  <input
                    id="password"
                    name="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="appearance-none block w-full px-3.5 py-2.5 border border-slate-300 rounded-xl shadow-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                  />
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-md text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400"
                >
                  {loading ? 'Verifying credentials...' : t('login')}
                </button>
              </div>

              <div className="relative flex items-center justify-center my-4">
                <div className="border-t border-slate-200 w-full"></div>
                <span className="absolute bg-white px-3 text-xs font-semibold text-slate-400 uppercase">Or</span>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => {
                    setPasskeyMode(true);
                    setError(null);
                  }}
                  className="w-full flex items-center justify-center space-x-2 py-3 px-4 border border-indigo-200 rounded-xl shadow-sm text-sm font-semibold text-indigo-600 bg-white hover:bg-indigo-50"
                >
                  <Fingerprint className="h-5 w-5" />
                  <span>Use Biometric / Passkey</span>
                </button>
              </div>
            </form>
          )}

          {!mfaRequired && (
            <div className="mt-6 text-center">
              <span className="text-sm text-slate-500">New to Agriverse? </span>
              <Link to="/signup" className="text-sm font-semibold text-indigo-600 hover:text-indigo-500">
                {t('signup')}
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
