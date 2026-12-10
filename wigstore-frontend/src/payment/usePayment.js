import { useEffect, useRef, useState } from 'react';
import * as gateway from './gateway';

const NETWORK = 'Error: bad connection. You were not charged. Try again.';
function messageFor(e) {
  if (e?.code === 'NETWORK') return NETWORK;
  if (e?.code === 'REJECTED' && e.detail) return `Error: ${e.detail.replace(/\.$/, '')}.`;
  return 'Error: something went wrong. You were not charged. Try again.';
}

// remembers, for this tab, that the request for an order was already sent, so a refresh
// cannot send a second payment for the same order
const sentKey = (orderId) => `payment-sent-${orderId}`;
function readSent(orderId) {
  try { return JSON.parse(sessionStorage.getItem(sentKey(orderId))); } catch { return null; }
}
function writeSent(orderId, value) {
  try { sessionStorage.setItem(sentKey(orderId), JSON.stringify(value)); } catch { /* ignore */ }
}

// One payment for one order.
//   idle -> loading -> pending -> success        (or loading -> error, and you can try again)
// "pending" means the request was sent and we are waiting for the seller to confirm the money arrived.
// When that happens the backend issues a receipt, and this hook notices it and moves to "success".
export default function usePayment({ order, currency }) {
  const orderId = order?.orderId;
  const earlier = orderId ? readSent(orderId) : null;

  const [status, setStatus] = useState(earlier ? 'pending' : 'idle');
  const [error, setError] = useState('');
  const [reference, setReference] = useState(earlier?.reference ?? '');
  const [receipt, setReceipt] = useState(null);
  const sending = useRef(false);

  async function pay({ method, payerPhone }) {
    if (sending.current || status === 'pending' || status === 'success') return;   // never pay twice
    sending.current = true;
    setStatus('loading');
    setError('');
    try {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        throw new gateway.PaymentError('NETWORK');
      }
      const result = await gateway.charge({ order, method, currency, payerPhone });
      writeSent(orderId, { reference: result.reference });
      setReference(result.reference);
      setStatus('pending');
    } catch (e) {
      setStatus('error');
      setError(messageFor(e));
    } finally {
      sending.current = false;
    }
  }

  // while pending, look for the receipt every few seconds
  useEffect(() => {
    if (status !== 'pending' || !orderId) return undefined;
    let stopped = false;
    async function check() {
      const found = await gateway.findReceipt({ order });
      if (!stopped && found) { setReceipt(found); setStatus('success'); }
    }
    check();
    const timer = setInterval(check, 5000);
    return () => { stopped = true; clearInterval(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, orderId]);

  return { status, error, pay, paid: status === 'success', waiting: status === 'pending', reference, receipt };
}
