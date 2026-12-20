import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { getReceipt } from '../api/orders';
import { useAuth } from '../context/AuthContext';
import { formatMoney } from '../utils/money';
import '../styles/receipt.css';
import Loader from '../components/Loader';

export const METHOD_LABEL = {
  AIRTEL_MONEY: 'Airtel Money', MTN_MONEY: 'MTN Money',
  ZAMTEL_MONEY: 'Zamtel Money', BANK_TRANSFER: 'Bank transfer',
};

const ASKED_KEY = 'updatesAsked';
const wasAsked = () => { try { return localStorage.getItem(ASKED_KEY) === '1'; } catch { return false; } };
const markAsked = () => { try { localStorage.setItem(ASKED_KEY, '1'); } catch { /* ignore */ } };

export const when = (iso) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export default function Receipt() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const token = params.get('token');
  const { user, ready } = useAuth();

  const [receipt, setReceipt] = useState(null);
  const [state, setState] = useState('loading');      // loading | ready | missing | offline
  const [asked, setAsked] = useState(wasAsked());
  const [subscribed, setSubscribed] = useState(false);

  async function load() {
    setState('loading');
    try {
      setReceipt(await getReceipt({ orderId: id, token: user ? null : token }));
      setState('ready');
    } catch (e) {
      setState(e instanceof TypeError ? 'offline' : 'missing');
    }
  }

  useEffect(() => { if (ready) load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [ready, id, token, user?.id]);

  async function answer(yes) {
    markAsked();
    setAsked(true);
    if (!yes) return;
    try {
      await api('/api/subscribe', { method: 'POST', body: { email: receipt.customerEmail, name: receipt.customerName } });
      setSubscribed(true);
    } catch { /* not critical */ }
  }

  if (state === 'loading') return <section className="receipt-page"><Loader label="Loading your receipt" /></section>;

  if (state !== 'ready') {
    return (
      <section className="receipt-page">
        <h1>Receipt</h1>
        <p>{state === 'offline'
          ? 'Error: bad connection. Try again.'
          : 'We cannot find this receipt yet. A receipt appears once your payment is confirmed. If you just paid, wait a moment and try again.'}</p>
        <div className="receipt-actions">
          <button className="btn" onClick={load}>Try again</button>
          <Link className="btn secondary" to="/">Back to the shop</Link>
        </div>
      </section>
    );
  }

  const r = receipt;
  const zmw = r.currencyPaid === 'ZMW';

  return (
    <section className="receipt-page">
      <article className="receipt" aria-label={`Receipt ${r.receiptNumber}`}>
        <header className="receipt-head">
          <p className="eyebrow">Receipt</p>
          <h1>{r.receiptNumber}</h1>
          <p className="wig-meta">{when(r.issuedAt)} · Order #{r.orderId}</p>
        </header>

        <div className="receipt-block">
          <span className="receipt-label">Paid by</span>
          <strong>{r.customerName}</strong>
          <span className="wig-meta">{r.customerEmail}{r.customerPhone ? ` · ${r.customerPhone}` : ''}</span>
        </div>

        <ul className="receipt-lines">
          {r.lines.map((l, i) => (
            <li key={i}>
              <span className="receipt-item">
                {l.wigName}
                <small>{l.quantity} × {formatMoney(l.unitPriceUsd, 'USD')}</small>
              </span>
              <span>{formatMoney(l.lineTotalUsd, 'USD')}</span>
            </li>
          ))}
        </ul>

        <div className="receipt-totals">
          <div><span>Total</span><strong>{formatMoney(r.totalUsd, 'USD')}</strong></div>
          {zmw && (
            <>
              <div><span>Paid in kwacha</span><strong>{formatMoney(r.amountPaid, 'ZMW')}</strong></div>
              <div className="wig-meta"><span>Rate that day</span><span>1 USD = {Number(r.exchangeRateUsed).toFixed(2)} ZMW</span></div>
            </>
          )}
          <div className="wig-meta"><span>Method</span><span>{METHOD_LABEL[r.paymentMethod] ?? r.paymentMethod}</span></div>
          {r.transactionReference && (
            <div className="wig-meta"><span>Reference</span><span>{r.transactionReference}</span></div>
          )}
        </div>

        <p className="receipt-thanks">Thank you for shopping with Lace Atelier.</p>
      </article>

      <div className="receipt-actions no-print">
        <button className="btn" onClick={() => window.print()}>Print or save as PDF</button>
        <Link className="btn secondary" to="/">Back to the shop</Link>
      </div>

      {!asked && !user?.emailConsent && (
        <div className="ask no-print">
          <p>Would you like us to keep your email so we can tell you when new wigs arrive?</p>
          <div className="receipt-actions">
            <button className="btn" onClick={() => answer(true)}>Yes, keep me updated</button>
            <button className="btn secondary" onClick={() => answer(false)}>No thanks</button>
          </div>
        </div>
      )}
      {subscribed && <p className="no-print">Thank you. We will email you about new wigs.</p>}
    </section>
  );
}
