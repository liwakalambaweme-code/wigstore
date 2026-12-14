import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { usePrefs } from '../context/PrefsContext';
import PasswordField from '../components/PasswordField';

function ChangePassword() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', again: '' });
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setDone(false);
    if (form.newPassword !== form.again) { setError('The two new passwords do not match'); return; }
    setBusy(true);
    try {
      await api('/api/users/me/password', {
        method: 'PUT',
        body: { currentPassword: form.currentPassword, newPassword: form.newPassword },
      });
      setForm({ currentPassword: '', newPassword: '', again: '' });
      setDone(true);
      setOpen(false);
    } catch (err) {
      setError(err instanceof TypeError ? 'Bad connection. Try again.' : err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <>
        {done && <p role="status">Password changed.</p>}
        <button className="btn secondary" onClick={() => { setOpen(true); setDone(false); }}>Change password</button>
      </>
    );
  }
  return (
    <section className="panel form-panel">
      <h2>Change password</h2>
      <form className="form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="cp-current">Current password</label>
          <PasswordField id="cp-current" autoComplete="current-password" required
                 value={form.currentPassword} onChange={set('currentPassword')} />
        </div>
        <div className="field">
          <label htmlFor="cp-new">New password (8 or more characters)</label>
          <PasswordField id="cp-new" autoComplete="new-password" minLength={8} required
                 value={form.newPassword} onChange={set('newPassword')} />
        </div>
        <div className="field">
          <label htmlFor="cp-again">New password again</label>
          <PasswordField id="cp-again" autoComplete="new-password" minLength={8} required
                 value={form.again} onChange={set('again')} />
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
        <button type="button" className="btn secondary" onClick={() => { setOpen(false); setError(''); }}>Cancel</button>
      </form>
    </section>
  );
}

export default function Account() {
  const { user, ready, logout } = useAuth();
  const { money } = usePrefs();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    if (user) api('/api/orders').then(setOrders).catch(() => {});
  }, [user]);

  if (!ready) return null;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <>
      <h1>Account</h1>
      <section className="panel">
        <div>{user.name}</div>
        <div className="wig-meta">{user.email} · {user.phoneNumber}</div>
        {user.role !== 'CUSTOMER' && <div className="wig-meta">Role: {user.role}</div>}
      </section>

      <h2>Your orders</h2>
      {orders.length === 0 && <p>No orders yet.</p>}
      <ul className="lines compact">
        {orders.map((o) => (
          <li key={o.id} className="line">
            <div className="line-body">
              <div className="line-name">Order #{o.id} · {o.status}</div>
              <div className="wig-meta">{o.items.map((i) => `${i.quantity}× ${i.wigName}`).join(', ')}</div>
              <div>{money(o.totalUsd)}</div>
            </div>
          </li>
        ))}
      </ul>
      {user.role !== 'CUSTOMER' && <Link className="btn" to="/seller">Seller dashboard</Link>}
      <Link className="btn secondary" to="/receipts">Your receipts</Link>
      <ChangePassword />
      <button className="btn secondary" onClick={() => { logout(); navigate('/'); }}>Log out</button>
    </>
  );
}