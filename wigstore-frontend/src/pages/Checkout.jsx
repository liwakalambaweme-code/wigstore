import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { usePrefs } from '../context/PrefsContext';
import { PAY_METHODS, WHATSAPP_NUMBER } from '../config';
import Icon from '../components/Icon';

export default function Checkout() {
  const { user } = useAuth();
  const { items, removeMany } = useCart();
  const { currency, money } = usePrefs();
  const location = useLocation();

  const ids = location.state?.ids ?? items.map((i) => i.wigId);
  // keep the lines in state: they leave the cart once the order exists, but the receipt still shows them
  const [lines] = useState(() => items.filter((i) => ids.includes(i.wigId)));
  const total = lines.reduce((s, i) => s + i.priceUsd * i.quantity, 0);

  const [form, setForm] = useState({
    name: user?.name ?? '', email: user?.email ?? '', phone: user?.phoneNumber ?? '',
    location: '', notes: '', method: 'AIRTEL_MONEY', payerPhone: user?.phoneNumber ?? '',
  });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const [order, setOrder] = useState(null);       // set once the order exists
  const [payment, setPayment] = useState(null);   // set once the payment request is made
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState(false);      // email-updates question answered
  const [subscribed, setSubscribed] = useState(false);

  async function createOrder() {
    const body = {
      items: lines.map((i) => ({ wigId: i.wigId, quantity: i.quantity })),
      deliveryAddress: form.location, city: '', deliveryNotes: form.notes,
    };
    if (user) return api('/api/orders/direct', { method: 'POST', body });
    return api('/api/guest/orders', {
      method: 'POST',
      body: { ...body, name: form.name, email: form.email, phone: form.phone },
    });
  }

  function startPayment(o) {
    const base = { method: form.method, currency, payerPhone: form.payerPhone || form.phone };
    if (user) return api(`/api/orders/${o.id}/payments`, { method: 'POST', body: base });
    return api(`/api/guest/orders/${o.id}/payments`, {
      method: 'POST', body: { ...base, token: o.guestToken },
    });
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      let o = order;
      if (!o) {
        o = await createOrder();
        setOrder(o);
        removeMany(ids);                       // these items are now in an order
      }
      setPayment(await startPayment(o));       // if this fails, the button retries only the payment
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function answer(yes) {
    setAsked(true);
    if (!yes) return;
    try {
      await api('/api/subscribe', { method: 'POST', body: { email: order.customerEmail ?? form.email, name: form.name } });
      setSubscribed(true);
    } catch { /* not critical */ }
  }

  if (lines.length === 0 && !order) return <Navigate to="/cart" replace />;

  // ---------- after the payment request: confirmation ----------
  if (payment) {
    const alreadyAgreed = user?.emailConsent;
    return (
      <section className="panel confirm">
        <span className="tick"><Icon name="check" size={28} /></span>
        <h1>Order #{order.id} received</h1>
        <p>
          {form.method === 'BANK_TRANSFER'
            ? 'Make the bank transfer and we will confirm it as soon as the money arrives.'
            : 'Approve the payment request on your phone. We confirm your order the moment it goes through.'}
        </p>
        <p className="wig-meta">Reference {payment.transactionReference}</p>
        <p>A receipt is on its way to <strong>{order.customerEmail ?? form.email}</strong>.</p>

        {!asked && !alreadyAgreed && (
          <div className="ask">
            <p>Would you like us to keep your email so we can tell you when new wigs arrive?</p>
            <div className="row">
              <button className="btn" onClick={() => answer(true)}>Yes, keep me updated</button>
              <button className="btn secondary" onClick={() => answer(false)}>No thanks</button>
            </div>
          </div>
        )}
        {subscribed && <p>Thank you. We will email you about new wigs.</p>}
        <Link className="btn secondary" to="/">Back to the shop</Link>
      </section>
    );
  }

  // ---------- the form ----------
  return (
    <>
      <h1>Checkout</h1>
      <ul className="lines compact">
        {lines.map((i) => (
          <li key={i.wigId} className="line">
            <div className="line-photo">{i.image && <img src={i.image} alt="" />}</div>
            <div className="line-body">
              <div className="line-name">{i.name}</div>
              <div className="wig-meta">{i.quantity} × {money(i.priceUsd)}</div>
            </div>
          </li>
        ))}
      </ul>
      <div className="summary"><span>Total</span><strong>{money(total)}</strong></div>

      <form className="form" onSubmit={submit}>
        {!user && (
          <>
            <div className="field"><label htmlFor="name">Name</label>
              <input id="name" required autoComplete="name" value={form.name} onChange={set('name')} /></div>
            <div className="field"><label htmlFor="email">Email (for your receipt)</label>
              <input id="email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} /></div>
            <div className="field"><label htmlFor="phone">Phone</label>
              <input id="phone" type="tel" required autoComplete="tel" inputMode="tel" value={form.phone} onChange={set('phone')} /></div>
          </>
        )}
        <div className="field"><label htmlFor="loc">Your location (or a number to call)</label>
          <input id="loc" required value={form.location} onChange={set('location')} /></div>
        <a className="link" target="_blank" rel="noreferrer"
           href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hello, I would like to chat about an order.')}`}>
          Prefer to chat? Message us on WhatsApp
        </a>
        <div className="field"><label htmlFor="notes">Notes (optional)</label>
          <input id="notes" value={form.notes} onChange={set('notes')} /></div>

        <fieldset className="methods">
          <legend>Pay with</legend>
          {PAY_METHODS.map((m) => (
            <label key={m.value} className="method" data-disabled={!m.ready}>
              <input type="radio" name="method" value={m.value} disabled={!m.ready}
                     checked={form.method === m.value} onChange={set('method')} />
              {m.label}{!m.ready && <small> · soon</small>}
            </label>
          ))}
        </fieldset>
        {form.method !== 'BANK_TRANSFER' && (
          <div className="field"><label htmlFor="payer">Mobile money number</label>
            <input id="payer" type="tel" inputMode="tel" required
                   value={form.payerPhone} onChange={set('payerPhone')} /></div>
        )}

        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>
          {busy ? 'Working…' : order ? 'Try the payment again' : `Pay ${money(total)}`}
        </button>
      </form>
    </>
  );
}