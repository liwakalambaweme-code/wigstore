import { useCallback, useEffect, useState } from 'react';
import { api, tokenStore } from './api';
import Login from './Login';
import Users from './Users';
import Rate from './Rate';
import Activity from './Activity';

// Only an ADMIN may be in here. The backend enforces it too; this just keeps the screen honest.
export default function App() {
  const [me, setMe] = useState(null);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState('users');
  const [unseen, setUnseen] = useState({ total: 0, errors: 0 });   // for the badge on the Activity tab

  useEffect(() => {
    if (!tokenStore.get()) { setReady(true); return; }
    api('/api/users/me')
      .then((u) => (u.role === 'ADMIN' ? setMe(u) : tokenStore.clear()))
      .catch(() => tokenStore.clear())
      .finally(() => setReady(true));
  }, []);

  // how many things in the activity log the master has not looked at yet
  const refreshUnseen = useCallback(() => {
    api('/api/admin/system-events/unseen-count').then(setUnseen).catch(() => {});
  }, []);
  useEffect(() => {
    if (!me) return undefined;
    refreshUnseen();
    const timer = setInterval(refreshUnseen, 60 * 1000);     // look again every minute
    return () => clearInterval(timer);
  }, [me, refreshUnseen]);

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
        <button role="tab" aria-selected={tab === 'activity'} onClick={() => setTab('activity')}>
          Activity{unseen.total > 0 && <span className="count" data-errors={unseen.errors > 0}>{unseen.total}</span>}
        </button>
      </nav>
      <main>
        {tab === 'users' && <Users me={me} />}
        {tab === 'rate' && <Rate />}
        {tab === 'activity' && <Activity onSeen={refreshUnseen} />}
      </main>
    </div>
  );
}
