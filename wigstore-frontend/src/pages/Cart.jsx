import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { usePrefs } from '../context/PrefsContext';
import Button from '../components/Button';
import Icon from '../components/Icon';
import '../styles/payment.css';   // the button styles live here
import '../styles/cart.css';

const EXIT_MS = 360;   // 450 ms entrance x 0.8: every exit is 20% shorter

export default function Cart() {
  const { items, setQuantity, remove } = useCart();
  const { money } = usePrefs();
  const navigate = useNavigate();

  const [chosen, setChosen] = useState(() => new Set(items.map((i) => i.wigId)));
  const [leaving, setLeaving] = useState(() => new Set());   // rows that are shrinking away
  const [go, setGo] = useState('idle');                      // checkout button: idle | loading
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const busy = go === 'loading';

  const toggle = (id) => setChosen((s) => {
    const n = new Set(s);
    n.has(id) ? n.delete(id) : n.add(id);
    return n;
  });
  const allSelected = items.length > 0 && items.every((i) => chosen.has(i.wigId));
  const toggleAll = () => setChosen(allSelected ? new Set() : new Set(items.map((i) => i.wigId)));

  // the row shrinks away first, then it is really removed
  function removeItem(id) {
    if (busy) return;
    setLeaving((s) => new Set(s).add(id));
    setTimeout(() => {
      remove(id);
      setLeaving((s) => { const n = new Set(s); n.delete(id); return n; });
    }, EXIT_MS);
  }

  const picked = items.filter((i) => chosen.has(i.wigId) && !leaving.has(i.wigId));
  const total = picked.reduce((sum, i) => sum + i.priceUsd * i.quantity, 0);
  const count = picked.reduce((n, i) => n + i.quantity, 0);

  function checkout() {
    if (picked.length === 0) return;
    setGo('loading');                       // dims, locks and shows the spinner
    timer.current = setTimeout(() => {
      navigate('/pay', { state: { totalUsd: total, ids: picked.map((i) => i.wigId) } });
    }, 900);
  }

  if (items.length === 0) {
    return (
      <section className="cart-page">
        <h1>Cart</h1>
        <p>Your cart is empty.</p>
        <Link className="btn" to="/">Browse wigs</Link>
      </section>
    );
  }

  return (
    <section className="cart-page">
      <h1>Cart</h1>
      <label className="check-row">
        <input type="checkbox" checked={allSelected} disabled={busy} onChange={toggleAll} /> Select all
      </label>

      <ul className="cart-list">
        {items.map((i, n) => (
          <li key={i.wigId} className="cart-row reveal" data-leaving={leaving.has(i.wigId)}
              style={{ '--i': Math.min(n, 8) }}>
            <div className="cart-row-inner">
              <article className="cart-item">
                <input type="checkbox" aria-label={`Select ${i.name}`} disabled={busy}
                       checked={chosen.has(i.wigId)} onChange={() => toggle(i.wigId)} />

                <div className="cart-photo">{i.image && <img src={i.image} alt="" />}</div>

                <div className="cart-body">
                  <div className="cart-name">{i.name}</div>
                  <div className="wig-meta">{i.lengthInches}" · {i.hairType === 'NATURAL' ? 'Natural' : 'Synthetic'}</div>
                  <div className="cart-price">{money(i.priceUsd)}</div>
                  <div className="cart-qty">
                    <button type="button" aria-label="Less" disabled={busy}
                            onClick={() => setQuantity(i.wigId, i.quantity - 1)}>−</button>
                    <span>{i.quantity}</span>
                    <button type="button" aria-label="More" disabled={busy}
                            onClick={() => setQuantity(i.wigId, i.quantity + 1)}>+</button>
                  </div>
                </div>

                <button type="button" className="cart-remove" disabled={busy}
                        aria-label={`Remove ${i.name} from cart`} onClick={() => removeItem(i.wigId)}>
                  <Icon name="close" size={18} />
                  <span>Remove from cart</span>
                </button>
              </article>
            </div>
          </li>
        ))}
      </ul>

      {/* bottom right: the one button that stands out */}
      <div className="cart-bar">
        <div className="cart-total">
          <small>{count} {count === 1 ? 'item' : 'items'}</small>
          <strong>{money(total)}</strong>
        </div>
        <div className="cart-checkout">
          <Button variant="primary" status={go} locked={picked.length === 0} onClick={checkout}>
            Checkout and pay for {count === 1 ? 'item' : 'items'}
          </Button>
        </div>
      </div>
    </section>
  );
}
