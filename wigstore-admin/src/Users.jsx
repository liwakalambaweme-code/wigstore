import { useEffect, useMemo, useState } from 'react';
import { api } from './api';

const FILTERS = [['ALL', 'All'], ['ADMIN', 'Admins'], ['SELLER', 'Sellers'], ['CUSTOMER', 'Customers'], ['BLOCKED', 'Blocked']];
const ROLE_LABEL = { ADMIN: 'Master', SELLER: 'Seller', CUSTOMER: 'Customer' };

function UserCard({ user, isMe, canBlock, onChange }) {
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const isAdmin = user.role === 'ADMIN';

  async function run(kind, job) {
    setBusy(kind);
    setError('');
    try {
      onChange(await job());
    } catch (e) {
      setError(e instanceof TypeError ? 'Error: bad connection. Try again.' : `Error: ${e.message}`);
    }
    setBusy('');
    setConfirming(false);
  }

  const setRole = (e) => run('role', () => api(`/api/admin/users/${user.id}/role`, { method: 'PUT', body: { role: e.target.value } }));
  const toggleBlock = () => run('block', () =>
    api(`/api/admin/users/${user.id}/${user.blocked ? 'unblock' : 'block'}`, { method: 'PUT' }));

  return (
    <li className="card" data-blocked={!!user.blocked}>
      <div className="card-top">
        <strong>{user.name}</strong>
        <span className="badge" data-role={user.role}>{ROLE_LABEL[user.role] ?? user.role}</span>
      </div>
      <div className="meta">{user.email}</div>
      {user.phoneNumber && <div className="meta">{user.phoneNumber}</div>}
      {user.blocked && <div className="tag">Blocked</div>}

      {isMe ? (
        <p className="meta">This is you.</p>
      ) : isAdmin ? (
        <p className="meta">Master account. Its role cannot be changed here.</p>
      ) : (
        <div className="actions">
          <label className="role-pick">Role
            <select value={user.role} onChange={setRole} disabled={!!busy}>
              <option value="CUSTOMER">Customer</option>
              <option value="SELLER">Seller</option>
            </select>
          </label>
          {!confirming ? (
            <button className={user.blocked ? 'secondary' : 'danger'} disabled={!canBlock || !!busy}
                    onClick={() => (user.blocked ? toggleBlock() : setConfirming(true))}>
              {busy === 'block' ? <span className="spinner" aria-label="Working" /> : user.blocked ? 'Unblock' : 'Block'}
            </button>
          ) : (
            <div className="confirm">
              <span>Block {user.name}? They will be signed out of the shop.</span>
              <button className="danger" onClick={toggleBlock}>Yes, block</button>
              <button className="secondary" onClick={() => setConfirming(false)}>Cancel</button>
            </div>
          )}
        </div>
      )}
      <p className="error" role="alert" data-open={!!error}>{error}</p>
    </li>
  );
}

export default function Users({ me }) {
  const [users, setUsers] = useState(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('ALL');

  function load() {
    setFailed(false);
    api('/api/admin/users').then(setUsers).catch(() => setFailed(true));
  }
  useEffect(load, []);

  // the backend says whether it supports blocking by sending a "blocked" field on every user
  const canBlock = users?.length > 0 && users.every((u) => typeof u.blocked === 'boolean');

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (users ?? []).filter((u) => {
      if (filter === 'BLOCKED' ? !u.blocked : filter !== 'ALL' && u.role !== filter) return false;
      return !q || [u.name, u.email, u.phoneNumber].some((v) => (v ?? '').toLowerCase().includes(q));
    });
  }, [users, query, filter]);

  const replace = (updated) => setUsers((list) => list.map((u) => (u.id === updated.id ? { ...u, ...updated } : u)));

  return (
    <section>
      <p className="eyebrow">Master console</p>
      <h1>Users</h1>

      {users && !canBlock && (
        <p className="note">Blocking is not switched on in the backend yet. Roles work. Blocking arrives with the next backend update.</p>
      )}

      <input className="search" type="search" placeholder="Search name, email or phone" value={query}
             onChange={(e) => setQuery(e.target.value)} aria-label="Search users" />
      <div className="chips" role="tablist" aria-label="Filter">
        {FILTERS.map(([v, l]) => (
          <button key={v} role="tab" aria-selected={filter === v} onClick={() => setFilter(v)}>{l}</button>
        ))}
      </div>

      {failed && <p>Error: could not load users. <button className="link" onClick={load}>Try again</button></p>}
      {users && shown.length === 0 && <p>No users match.</p>}
      <ul className="cards">
        {shown.map((u) => (
          <UserCard key={u.id} user={u} isMe={u.id === me.id} canBlock={canBlock} onChange={replace} />
        ))}
      </ul>
    </section>
  );
}
