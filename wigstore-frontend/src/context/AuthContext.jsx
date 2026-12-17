import { createContext, useContext, useEffect, useState } from 'react';
import { api, tokenStore } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  // on page load: if a token is saved, ask the server who it belongs to
  useEffect(() => {
    if (!tokenStore.get()) { setReady(true); return; }
    api('/api/users/me')
      .then(setUser)
      .catch(() => tokenStore.clear())      // expired or invalid token
      .finally(() => setReady(true));
  }, []);

  function accept(res) {
    tokenStore.set(res.token);
    // logging in again cancelled a pending account deletion: remember it so the Account page can say so
    if (res.restored) { try { sessionStorage.setItem('la-restored', '1'); } catch { /* ignore */ } }
    setUser(res.user);
    return res.user;
  }

  const value = {
    user,
    ready,
    login: async (email, password) =>
      accept(await api('/api/auth/login', { method: 'POST', body: { email, password } })),
    register: async (data) =>
      accept(await api('/api/auth/register', { method: 'POST', body: data })),
    logout: () => { tokenStore.clear(); setUser(null); },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
