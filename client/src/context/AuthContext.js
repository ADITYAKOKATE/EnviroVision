import React from 'react';
import axios from 'axios';

export const AuthContext = React.createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = React.useState(null);
  const [token, setToken] = React.useState(localStorage.getItem('token') || null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    async function init() {
      try {
        if (token) {
          const res = await axios.get('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } });
          setUser(res.data?.data?.user || null);
        } else {
          setUser({ guest: true, name: 'Guest' });
        }
      } catch {
        setUser({ guest: true, name: 'Guest' });
      }
      setLoading(false);
    }
    init();
  }, [token]);

  // Auto-Detect Location on Login
  React.useEffect(() => {
    if (user && !user.guest && (!user.location || !user.location.lat)) {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(async (pos) => {
          const { latitude, longitude } = pos.coords;
          try {
            await updateProfile({
              location: { lat: latitude, lon: longitude }
            });
          } catch (e) {
            console.warn('Auto-location update failed', e);
          }
        }, (err) => {
          console.warn('User denied location', err);
        });
      }
    }
  }, [user]);

  const login = async (email, password) => {
    const res = await axios.post('/api/auth/login', { email, password });
    localStorage.setItem('token', res.data.token);
    setToken(res.data.token);
    setUser(res.data.data.user);
  };

  const signup = async (name, email, password, phone) => {
    const res = await axios.post('/api/auth/signup', { name, email, password, phone });
    localStorage.setItem('token', res.data.token);
    setToken(res.data.token);
    setUser(res.data.data.user);
  };

  const continueAsGuest = async () => {
    try {
      const res = await axios.post('/api/auth/guest');
      localStorage.setItem('token', res.data.token);
      setToken(res.data.token);
      setUser(res.data.data.user);
    } catch {
      setUser({ guest: true, name: 'Guest' });
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser({ guest: true, name: 'Guest' });
  };

  const updateProfile = async (updates) => {
    const res = await axios.put('/api/auth/me', updates, { headers: { Authorization: `Bearer ${token}` } });
    setUser(res.data.data.user);
  };

  const value = { user, token, loading, login, signup, logout, continueAsGuest, updateProfile };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}


