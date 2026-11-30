import { createContext, useContext, useEffect, useState } from 'react';
import { authService } from '../services/auth.service';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('shelf_access_token');
    if (!token) {
      setLoading(false);
      return;
    }

    authService
      .getMe()
      .then((res) => setUser(res.data.user))
      .catch(() => {
        localStorage.removeItem('shelf_access_token');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const persistSession = (data) => {
    localStorage.setItem('shelf_access_token', data.accessToken);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const res = await authService.register(payload);
    return persistSession(res.data);
  };

  const login = async (payload) => {
    const res = await authService.login(payload);
    return persistSession(res.data);
  };

  const adminLogin = async (payload) => {
    const res = await authService.adminLogin(payload);
    return persistSession(res.data);
  };

  const googleLogin = async (idToken) => {
    const res = await authService.googleLogin(idToken);
    return persistSession(res.data);
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      localStorage.removeItem('shelf_access_token');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isSuperAdmin: user?.role === 'super_admin',
        register,
        login,
        adminLogin,
        googleLogin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
