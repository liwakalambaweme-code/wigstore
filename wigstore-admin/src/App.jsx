import { useEffect, useState } from 'react';
import { api, tokenStore } from './api';
import Login from './Login';
import Users from './Users';

// Only an ADMIN may be in here. The backend enforces it too; this just keeps the screen honest.
export default function App() {
  const [me, setMe] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!tokenStore.get()) { setReady(true); return; }
    api('/api/users/me')
      .then((u) => (u.role === 'ADMIN' ? setMe(u) : tokenStore.clear()))
      .catch(() => tokenStore.clear())
      .finally(() => setReady(true));
  }, []);

  function logout() { tokenStore.clear(); setMe(null); }

  if (!ready) return null;
  if (!me) return <Login onDone={setMe} />;

  return (
    <div className="shell">
      <header className="bar">
        <span className="brand">LACE ATELIER <em>Master</em></span>
        <button className="ghost" onClick={logout}>Log out</button>
      </header>
      <main><Users me={me} /></main>
    </div>
  );
}
