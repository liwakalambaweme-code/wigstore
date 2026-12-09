import { useRef, useState } from 'react';
import * as gateway from './gateway';

const MESSAGES = {
  INVALID_DETAILS: 'Error: invalid details. Check them and try again. You were not charged.',
  NETWORK: 'Error: bad connection. You were not charged. Try again.',
  CONFIRM_FAILED: 'Error: we could not confirm the payment. Any money taken has been returned.',
};
const messageFor = (e) =>
  MESSAGES[e?.code] ?? 'Error: something went wrong. You were not charged. Try again.';

const newKey = () =>
  (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`);

// One payment, all or nothing.
//
// Think of a bank teller moving money between two accounts: either both sides change or neither does.
// Each step that worked leaves behind an "undo". If a later step fails (or the attempt is cancelled),
// the undos run backwards, so nothing is left half done.
export default function usePayment({ orderId, amount }) {
  const [status, setStatus] = useState('idle');     // idle | loading | success | error
  const [error, setError] = useState('');

  const key = useRef(newKey());      // idempotency key: the real server should treat repeats of it as ONE payment
  const attempt = useRef(null);      // the attempt running right now, if any
  const paid = useRef(false);        // once true, this page can never pay again

  function rollback(a) {
    a.rollback ??= (async () => {
      while (a.undo.length) {
        try { await a.undo.pop()(); } catch { /* keep undoing the rest */ }
      }
    })();
    return a.rollback;
  }

  // run one step, and remember how to undo it
  async function step(a, work, undo) {
    const result = await work();
    if (undo) a.undo.push(() => undo(result));
    return result;
  }

  async function pay(details) {
    if (paid.current) return;                       // only ever pay once

    // pressed again while a payment is still running: cancel it, undo it fully, then start over
    if (attempt.current) {
      const old = attempt.current;
      old.superseded = true;
      old.controller.abort();
      await rollback(old);
    }

    const a = { controller: new AbortController(), undo: [], rollback: null, superseded: false };
    const { signal } = a.controller;
    attempt.current = a;
    setStatus('loading');
    setError('');

    try {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        throw new gateway.PaymentError('NETWORK');
      }
      await step(a, () => gateway.reserve({ orderId, key: key.current, signal }), gateway.release);
      await step(a, () => gateway.charge({ amount, details, key: key.current, signal }), gateway.refund);
      await gateway.confirm({ orderId, details, signal });

      paid.current = true;
      a.undo.length = 0;                            // it worked: nothing to undo any more
      setStatus('success');
    } catch (e) {
      await rollback(a);                            // anything that was done is undone
      if (a.superseded) return;                     // a newer attempt took over; it reports the outcome
      setStatus('error');
      setError(messageFor(e));
    } finally {
      if (attempt.current === a) attempt.current = null;
    }
  }

  return { status, error, pay, paid: status === 'success' };
}
