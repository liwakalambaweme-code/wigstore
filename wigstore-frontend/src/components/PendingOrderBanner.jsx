import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { loadPending, savePending } from '../api/orders';
import { useAuth } from '../context/AuthContext';
import { usePrefs } from '../context/PrefsContext';
import '../styles/pending.css';

// Shown at the top of every page while the customer has an order they have not paid for yet.
// It gives them the two things that were missing: a way back to the payment page, and a way to cancel.
export default function PendingOrderBanner() {
  const { user, ready } = useAuth();
  const { money } = usePrefs();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [order, setOrder] = useState(null);      // { orderId, totalUsd, guestToken }
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);           // bump to look again

  // look for an unpaid order: logged in = ask the server, guest = the order remembered in this tab
  useEffect(() => {
    if (!ready) return undefined;
    let stop = false;
    async function find() {
      try {
        if (user) {
          const list = await api('/api/orders');
          const p = list.find((o) => o.status === 'PENDING');
          if (!stop) setOrder(p ? { orderId: p.id, totalUsd: Number(p.totalUsd), guestToken: null } : null);
        } else {
          const p = loadPending();
          if (!p?.guestToken) { if (!stop) setOrder(null); return; }
          const o = await api(`/api/guest/orders/${p.orderId}?token=${encodeURIComponent(p.guestToken)}`);
          if (!stop) setOrder(o.status === 'PENDING' ? { ...p, totalUsd: Number(o.totalUsd) } : null);
        }
      } catch {
        if (!stop) setOrder(null);
      }
    }
    find();
    return () => { stop = true; };
  }, [user, ready, pathname, tick]);

  if (!order || pathname.startsWith('/pay')) return null;

  function payNow() {
    const pending = {
      orderId: order.orderId, guestToken: order.guestToken ?? null,
      totalUsd: order.totalUsd, phone: user?.phoneNumber ?? order.phone ?? '',
    };
    savePending(pending);
    navigate('/pay', { state: pending });
  }

  async function cancel() {
    setBusy(true);
    setError('');
    try {
      const path = order.guestToken
        ? `/api/guest/orders/${order.orderId}/cancel?token=${encodeURIComponent(order.guestToken)}`
        : `/api/orders/${order.orderId}/cancel`;
      await api(path, { method: 'PUT' });
      try { sessionStorage.removeItem('pendingOrder'); } catch { /* ignore */ }
      setConfirming(false);
      setOrder(null);
      setTick((n) => n + 1);                   // maybe there is another unpaid order
    } catch (err) {
      setError(err instanceof TypeError ? 'Bad connection. Try again.' : err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel pending-bar" role="status">
      <div className="pending-text">
        <strong>You have an unpaid order</strong>
        <div className="wig-meta">Order #{order.orderId} · {money(order.totalUsd)}</div>
      </div>
      <div className="pending-actions">
        {!confirming ? (
          <>
            <button className="btn" onClick={payNow}>Pay now</button>
            <button className="btn secondary" onClick={() => { setConfirming(true); setError(''); }}>Cancel order</button>
          </>
        ) : (
          <>
            <span>Cancel this order?</span>
            <button className="btn" onClick={cancel} disabled={busy}>{busy ? 'Cancelling…' : 'Yes, cancel'}</button>
            <button className="btn secondary" onClick={() => setConfirming(false)} disabled={busy}>Keep it</button>
          </>
        )}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
