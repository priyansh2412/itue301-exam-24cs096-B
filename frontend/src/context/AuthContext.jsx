import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('medislot_token') || null);
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('medislot_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const role = user?.role || null;

  function login(nextToken, nextUser) {
    localStorage.setItem('medislot_token', nextToken);
    localStorage.setItem('medislot_user', JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }

  function logout() {
    localStorage.removeItem('medislot_token');
    localStorage.removeItem('medislot_user');
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
