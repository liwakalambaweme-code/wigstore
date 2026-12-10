import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { usePrefs } from '../context/PrefsContext';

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
      <button className="btn secondary" onClick={() => { logout(); navigate('/'); }}>Log out</button>
    </>
  );
}