import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { usePrefs } from '../context/PrefsContext';
import { createOrder, savePending } from '../api/orders';
import { WHATSAPP_NUMBER } from '../config';
import Button from '../components/Button';
import '../styles/payment.css';

// Step between the cart and the payment page: who is buying and where to reach them.
// Pressing the button creates the order on the backend, then moves on to /pay.
export default function Checkout() {
  const { user, ready } = useAuth();
  const { items, removeMany } = useCart();
  const { money } = usePrefs();
  const navigate = useNavigate();
  const location = useLocation();

  const ids = location.state?.ids ?? items.map((i) => i.wigId);
  const [lines] = useState(() => items.filter((i) => ids.includes(i.wigId)));
  const total = lines.reduce((s, i) => s + i.priceUsd * i.quantity, 0);

  const [form, setForm] = useState({
    name: user?.name ?? '', email: user?.email ?? '', phone: user?.phoneNumber ?? '',
    location: '', notes: '',
  });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const order = await createOrder({
        user, lines, contact: form, location: form.location, notes: form.notes,
      });
      const pending = {
        orderId: order.id, guestToken: order.guestToken ?? null,
        totalUsd: Number(order.totalUsd), phone: order.customerPhone ?? form.phone,
      };
      savePending(pending);
      removeMany(ids);                          // these items now live in the order
      navigate('/pay', { state: pending, replace: true });
    } catch (err) {
      setBusy(false);
      setError(err instanceof TypeError ? 'Error: bad connection. Try again.' : `Error: ${err.message}`);
    }
  }

  if (!ready) return null;
  if (lines.length === 0) return <Navigate to="/cart" replace />;

  return (
    <section className="pay">
      <p className="eyebrow">Checkout</p>
      <h1>Your details</h1>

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
      <div className="pay-summary"><span>Total</span><strong>{money(total)}</strong></div>

      <form className="form" onSubmit={submit}>
        {!user && (
          <>
            <div className="field"><label htmlFor="name">Name</label>
              <input id="name" required autoComplete="name" value={form.name} onChange={set('name')} /></div>
            <div className="field"><label htmlFor="email">Email (your receipt is sent here)</label>
              <input id="email" type="email" required autoComplete="email" pattern="[^@\s]+@[^@\s]+\.[A-Za-z]{2,}" title="Enter a full email address, like name@gmail.com" value={form.email} onChange={set('email')} /></div>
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

        <Button type="submit" variant="primary" status={busy ? 'loading' : 'idle'} error={error}>
          Continue to payment
        </Button>
        <Button variant="secondary" locked={busy} onClick={() => navigate('/cart')}>Back to cart</Button>
      </form>
    </section>
  );
}
