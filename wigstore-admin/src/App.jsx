import { useEffect, useState } from 'react';
import { api, tokenStore } from './api';
import Login from './Login';
import Users from './Users';
import Rate from './Rate';

// Only an ADMIN may be in here. The backend enforces it too; this just keeps the screen honest.
export default function App() {
  const [me, setMe] = useState(null);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState('users');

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
      <nav className="chips tabs" role="tablist" aria-label="Sections">
        <button role="tab" aria-selected={tab === 'users'} onClick={() => setTab('users')}>Users</button>
        <button role="tab" aria-selected={tab === 'rate'} onClick={() => setTab('rate')}>Exchange rate</button>
      </nav>
      <main>{tab === 'users' ? <Users me={me} /> : <Rate />}</main>
    </div>
  );
}
