import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { usePrefs } from '../context/PrefsContext';
import Button from '../components/Button';
import usePayment from '../payment/usePayment';
import { requestHelp } from '../payment/gateway';
import { markPurchased } from '../api/reviews';
import { loadPending } from '../api/orders';
import '../styles/payment.css';
import '../styles/receipt.css';

// logo = the file name (without the ending) inside  public/logos/  - see the README there
const MOBILE = [
  { id: 'AIRTEL_MONEY', label: 'Airtel Money', logo: 'airtel' },
  { id: 'MTN_MONEY', label: 'MTN Money', logo: 'mtn' },
  { id: 'ZAMTEL_MONEY', label: 'Zamtel Money', logo: 'zamtel' },
];
const LOGO_TYPES = ['svg', 'png', 'webp', 'jpg'];

// shows /logos/<name>.svg (or .png, .webp, .jpg). If none exists yet, a plain letter badge shows instead.
function Logo({ name, label }) {
  const [tryIndex, setTryIndex] = useState(0);
  if (tryIndex >= LOGO_TYPES.length) {
    return <span className="pm-logo fallback" aria-hidden="true">{label[0]}</span>;
  }
  return (
    <span className="pm-logo" aria-hidden="true">
      <img src={`/logos/${name}.${LOGO_TYPES[tryIndex]}`} alt=""
           onError={() => setTryIndex((i) => i + 1)} />
    </span>
  );
}

function PhoneIcon() {
  return (
    <span className="pm-logo fallback" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.25"
           strokeLinecap="round" strokeLinejoin="round">
        <rect x="7" y="3.5" width="10" height="17" rx="2" />
        <path d="M11 17.5h2" />
      </svg>
    </span>
  );
}

function BankIcon() {
  return (
    <span className="pm-logo fallback" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.25"
           strokeLinecap="round" strokeLinejoin="round">
        <path d="M3.5 9.5L12 4.5l8.5 5M5.5 10v8M9.5 10v8M14.5 10v8M18.5 10v8M3.5 19.5h17" />
      </svg>
    </span>
  );
}
const BANK = 'BANK_PAYMENT';

function Chevron({ open }) {
  return (
    <svg className="pm-chev" data-open={open} viewBox="0 0 24 24" width="20" height="20" fill="none"
         stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6.5 9.5l5.5 5.5 5.5-5.5" />
    </svg>
  );
}

export default function Payment() {
  const { money, currency, rate, refreshRate } = usePrefs();
  const navigate = useNavigate();
  const location = useLocation();

  // the checkout step created the order and handed it over (it is also kept for this tab, for refreshes)
  const order = location.state?.orderId ? location.state : loadPending();
  const totalUsd = order?.totalUsd ?? 0;

  // paying in kwacha: get a brand new rate as soon as this page opens
  useEffect(() => { if (currency === 'ZMW') refreshRate(true); }, [currency, refreshRate]);

  const { status, error, pay, paid, waiting, reference } = usePayment({ order, currency });

  const [open, setOpen] = useState(false);          // the mobile money list
  const [method, setMethod] = useState('');
  const [account, setAccount] = useState('');       // mobile money number, or bank account number
  const [holder, setHolder] = useState('');
  const [expiry, setExpiry] = useState('');         // bank card: MM/YY
  const [cvv, setCvv] = useState('');               // bank card: 3 or 4 digits
  const [localError, setLocalError] = useState('');
  const [help, setHelp] = useState({ status: 'idle', error: '' });

  // after a successful payment, remember it so the reviews page lets this visitor write one
  useEffect(() => { if (paid) markPurchased(order); }, [paid]);

  const busy = status === 'loading';
  const frozen = busy || waiting || paid;           // nothing can change during or after a payment
  const isBank = method === BANK;
  const mobile = MOBILE.find((m) => m.id === method);

  function choose(id) {
    if (frozen) return;
    setMethod(id);
    setOpen(false);
    setLocalError('');
  }

  function submit() {
    // quick checks first, so a typo never starts a payment
    const digits = account.replace(/\D/g, '');
    if (!method) return setLocalError('Error: choose how you want to pay.');
    if (method === 'ZAMTEL_MONEY') {
      return setLocalError('Error: Zamtel Money is coming soon. Please use Airtel Money or Bank payment.');
    }
    if (digits.length < 9) {
      return setLocalError(isBank
        ? 'Error: invalid details. Enter your account number.'
        : 'Error: invalid details. Enter a valid mobile money number.');
    }
    if (isBank && !holder.trim()) return setLocalError('Error: invalid details. Enter the account holder name.');
    setLocalError('');
    if (isBank) {
      const m = /^(\d{2})\/(\d{2})$/.exec(expiry);
      const month = m ? Number(m[1]) : 0;
      const now = new Date();
      const expired = m && (2000 + Number(m[2]) < now.getFullYear()
        || (2000 + Number(m[2]) === now.getFullYear() && month < now.getMonth() + 1));
      if (!m || month < 1 || month > 12) return setLocalError('Error: invalid details. Enter the expiry date as MM/YY.');
      if (expired) return setLocalError('Error: this card has expired.');
      if (!/^\d{3,4}$/.test(cvv)) return setLocalError('Error: invalid details. Enter the 3 or 4 digit security number (CVV).');
    }
    setLocalError('');
    // the backend only needs the method and a phone number. Card details are checked here and never sent.
    pay({ method: isBank ? 'BANK_TRANSFER' : method, payerPhone: isBank ? order.phone : account });
  }

  async function needHelp() {
    setHelp({ status: 'loading', error: '' });
    try {
      await requestHelp();
      setHelp({ status: 'success', error: '' });
      setTimeout(() => setHelp({ status: 'idle', error: '' }), 2200);
    } catch {
      setHelp({ status: 'error', error: 'Error: bad connection. Try again.' });
    }
  }

  const primaryError = localError || (status === 'error' ? error : '');
  const receiptPath = order
    ? `/receipt/${order.orderId}${order.guestToken ? `?token=${encodeURIComponent(order.guestToken)}` : ''}`
    : '/';

  if (!order) return <Navigate to="/cart" replace />;

  return (
    <section className="pay">
      <p className="eyebrow reveal">Payment</p>
      <h1 className="reveal" style={{ '--i': 1 }}>Pay for your order</h1>

      <div className="pay-summary reveal" style={{ '--i': 2 }}>
        <span>Total</span>
        <strong>{money(totalUsd)}</strong>
      </div>
      {currency === 'ZMW' && rate && (
        <p className="rate-note reveal" style={{ '--i': 2 }}>
          Rate for this payment: $1 = K{rate.toFixed(2)}. The final kwacha amount is fixed when you press Pay, so it can differ slightly from the prices you browsed.
        </p>
      )}

      {/* ---- how to pay ---- */}
      <div className="pm reveal" style={{ '--i': 3 }} role="group" aria-label="Payment method">
        <button type="button" className="pm-row" aria-expanded={open} aria-controls="mobile-list"
                disabled={frozen} onClick={() => setOpen(!open)}>
          {mobile ? <Logo key={mobile.logo} name={mobile.logo} label={mobile.label} /> : <PhoneIcon />}
          <span className="pm-text">
            Mobile money
            {mobile && <small>{mobile.label}</small>}
          </span>
          <span className="pm-dot" data-on={Boolean(mobile)} />
          <Chevron open={open} />
        </button>

        <div id="mobile-list" className="dd" data-open={open}>
          <div className="dd-inner" role="radiogroup" aria-label="Mobile money" inert={!open}>
            {MOBILE.map((m, i) => (
              <button key={m.id} type="button" role="radio" aria-checked={method === m.id}
                      className="opt" style={{ '--i': i }} onClick={() => choose(m.id)}>
                <Logo name={m.logo} label={m.label} />
                <span className="opt-label">{m.label}</span>
                <span className="pm-dot small" data-on={method === m.id} />
              </button>
            ))}
          </div>
        </div>

        <button type="button" className="pm-row" role="radio" aria-checked={isBank}
                disabled={frozen} onClick={() => { setOpen(false); choose(BANK); }}>
          <BankIcon />
          <span className="pm-text">Bank payment</span>
          <span className="pm-dot" data-on={isBank} />
        </button>
      </div>

      {/* ---- details for the chosen method ---- */}
      <div className="pay-fields" data-open={Boolean(method)}>
        <div inert={!method}>
          <div className="form">
            {isBank && (
              <div className="field">
                <label htmlFor="holder">Account holder</label>
                <input id="holder" autoComplete="name" value={holder} readOnly={frozen}
                       onChange={(e) => { setHolder(e.target.value); setLocalError(''); }} />
              </div>
            )}
            <div className="field">
              <label htmlFor="account">{isBank ? 'Account number' : `${mobile?.label ?? 'Mobile money'} number`}</label>
              <input id="account" type="tel" inputMode="numeric" autoComplete="tel" readOnly={frozen}
                     value={account} onChange={(e) => { setAccount(e.target.value); setLocalError(''); }} />
            </div>
            {isBank && (
              <div className="field-row">
                <div className="field">
                  <label htmlFor="expiry">Expiry date</label>
                  <input id="expiry" inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY" maxLength={5}
                         readOnly={frozen} value={expiry}
                         onChange={(e) => {
                           const d = e.target.value.replace(/\D/g, '').slice(0, 4);
                           setExpiry(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d);
                           setLocalError('');
                         }} />
                </div>
                <div className="field">
                  <label htmlFor="cvv">CVV</label>
                  <input id="cvv" type="password" inputMode="numeric" autoComplete="cc-csc" placeholder="123" maxLength={4}
                         readOnly={frozen} value={cvv}
                         onChange={(e) => { setCvv(e.target.value.replace(/\D/g, '').slice(0, 4)); setLocalError(''); }} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ---- buttons ---- */}
      <div className="pay-actions">
        <Button variant="primary" status={waiting ? 'idle' : status} error={primaryError} onClick={submit} locked={frozen}>
          {waiting ? 'Request sent' : `Pay ${money(totalUsd)}`}
        </Button>

        {waiting && (
          <div className="pay-waiting" role="status">
            <p><strong>Payment request sent.</strong> Approve it on your phone, or make your bank transfer,
              and quote reference <b>{reference}</b>.</p>
            <p>This page updates when we confirm the money. Your receipt is also emailed to you.</p>
          </div>
        )}
        {paid && <p className="pay-done" role="status">Payment received. Thank you!</p>}

        {paid ? (
          <>
            <Button variant="secondary" onClick={() => navigate(receiptPath)}>View receipt</Button>
            <Button variant="tertiary" onClick={() => navigate('/reviews')}>Write a review</Button>
            <Button variant="tertiary" onClick={() => navigate('/')}>Continue shopping</Button>
          </>
        ) : (
          <>
            <Button variant="secondary" locked={busy} onClick={() => navigate('/')}>
              {waiting ? 'Continue shopping' : 'Back to shop'}
            </Button>
            <Button variant="tertiary" status={help.status} error={help.error} locked={busy} onClick={needHelp}>
              Need help?
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
