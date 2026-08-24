import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.js';
import Landing from './pages/Landing.js';
import Login from './pages/Login.js';
import Signup from './pages/Signup.js';
import Dashboard from './pages/Dashboard.js';
import TripForm from './pages/TripForm.js';
import ItineraryDetails from './pages/ItineraryDetails.js';
import Checkout from './pages/Checkout.js';
import ExpenseTracker from './pages/ExpenseTracker.js';
import ShareTrip from './pages/ShareTrip.js';
import './index.css';

// Route Guard for Protected Pages
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { accessToken } = useAuth();
  if (!accessToken) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Pages */}
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/share/:id" element={<ShareTrip />} />

          {/* Protected Pages */}
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } />
          
          <Route path="/plan-trip" element={
            <ProtectedRoute>
              <TripForm />
            </ProtectedRoute>
          } />

          <Route path="/trip/:id" element={
            <ProtectedRoute>
              <ItineraryDetails />
            </ProtectedRoute>
          } />

          <Route path="/trip/:id/checkout" element={
            <ProtectedRoute>
              <Checkout />
            </ProtectedRoute>
          } />

          <Route path="/trip/:id/expenses" element={
            <ProtectedRoute>
              <ExpenseTracker />
            </ProtectedRoute>
          } />

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  </React.StrictMode>
);
