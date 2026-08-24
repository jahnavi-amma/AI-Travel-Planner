import React, { createContext, useContext, useState, useEffect } from 'react';

interface User {
  id: string;
  username: string;
  email: string;
}

interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  stepUpToken: string | null;
  login: (usernameOrEmail: string, password: string) => Promise<{ mfaRequired: boolean; userId: string; message: string }>;
  verifyMfa: (userId: string, otpCode: string) => Promise<void>;
  signup: (username: string, email: string, password: string, confirmPassword: string) => Promise<void>;
  stepUpVerify: (password: string) => Promise<void>;
  clearStepUp: () => void;
  logout: () => void;
  registerMockPasskey: () => Promise<string>;
  loginMockPasskey: (usernameOrEmail: string) => Promise<void>;
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [accessToken, setAccessToken] = useState<string | null>(() => {
    return localStorage.getItem('accessToken');
  });
  const [refreshToken, setRefreshToken] = useState<string | null>(() => {
    return localStorage.getItem('refreshToken');
  });
  const [stepUpToken, setStepUpToken] = useState<string | null>(() => {
    return sessionStorage.getItem('stepUpToken');
  });

  // Token refresh loop
  useEffect(() => {
    if (!refreshToken) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/auth/refresh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken })
        });
        if (res.ok) {
          const data = await res.json();
          setAccessToken(data.accessToken);
          localStorage.setItem('accessToken', data.accessToken);
          console.log('Access token refreshed successfully.');
        } else {
          // Refresh token expired or invalid, log out
          logout();
        }
      } catch (err) {
        console.error('Failed to auto refresh token:', err);
      }
    }, 12 * 60 * 1000); // 12 minutes (token expires in 15m)

    return () => clearInterval(interval);
  }, [refreshToken]);

  // Handle step-up token expiry locally
  useEffect(() => {
    if (!stepUpToken) return;
    const timer = setTimeout(() => {
      clearStepUp();
      alert('Your high-security step-up verification has expired. Please authenticate again before checkout.');
    }, 5 * 60 * 1000); // 5 minutes

    return () => clearTimeout(timer);
  }, [stepUpToken]);

  const signup = async (username: string, email: string, password: string, confirmPassword: string) => {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password, confirmPassword })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Signup failed.');
    }
  };

  const login = async (usernameOrEmail: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usernameOrEmail, password })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Login failed.');
    }

    if (data.accessToken && data.refreshToken) {
      setUser(data.user);
      setAccessToken(data.accessToken);
      setRefreshToken(data.refreshToken);

      localStorage.setItem('user', JSON.stringify(data.user));
      localStorage.setItem('accessToken', data.accessToken);
      localStorage.setItem('refreshToken', data.refreshToken);
      return {
        mfaRequired: false,
        userId: '',
        message: ''
      };
    }

    return {
      mfaRequired: data.mfaRequired || false,
      userId: data.userId || '',
      message: data.message || ''
    };
  };

  const verifyMfa = async (userId: string, otpCode: string) => {
    const res = await fetch('/api/auth/verify-mfa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, otpCode })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'MFA verification failed.');
    }

    setUser(data.user);
    setAccessToken(data.accessToken);
    setRefreshToken(data.refreshToken);

    localStorage.setItem('user', JSON.stringify(data.user));
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
  };

  const stepUpVerify = async (password: string) => {
    const res = await authFetch('/api/auth/step-up', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Re-authentication failed.');
    }

    setStepUpToken(data.stepUpToken);
    sessionStorage.setItem('stepUpToken', data.stepUpToken);
  };

  const clearStepUp = () => {
    setStepUpToken(null);
    sessionStorage.removeItem('stepUpToken');
  };

  const logout = () => {
    setUser(null);
    setAccessToken(null);
    setRefreshToken(null);
    setStepUpToken(null);

    localStorage.removeItem('user');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    sessionStorage.removeItem('stepUpToken');
  };

  const registerMockPasskey = async () => {
    const res = await authFetch('/api/auth/passkey/register', {
      method: 'POST'
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Passkey registration failed.');
    }
    return data.message;
  };

  const loginMockPasskey = async (usernameOrEmail: string) => {
    const res = await fetch('/api/auth/passkey/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usernameOrEmail })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Passkey authentication failed.');
    }

    setUser(data.user);
    setAccessToken(data.accessToken);
    setRefreshToken(data.refreshToken);

    localStorage.setItem('user', JSON.stringify(data.user));
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
  };

  const authFetch = async (url: string, options: RequestInit = {}) => {
    const headers: Record<string, string> = {
      ...(options.headers as Record<string, string>)
    };

    if (accessToken) {
      headers['Authorization'] = `Bearer ${accessToken}`;
    }
    if (stepUpToken) {
      headers['x-step-up-token'] = stepUpToken;
    }

    return fetch(url, {
      ...options,
      headers
    });
  };

  return (
    <AuthContext.Provider value={{
      user,
      accessToken,
      stepUpToken,
      login,
      verifyMfa,
      signup,
      stepUpVerify,
      clearStepUp,
      logout,
      registerMockPasskey,
      loginMockPasskey,
      authFetch
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
