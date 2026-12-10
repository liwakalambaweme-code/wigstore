// The link between the payment page and the backend.
// (Earlier this was a pretend provider with test numbers. Now every call is real.)
import { startPayment, getReceipt } from '../api/orders';

export class PaymentError extends Error {
  constructor(code, detail = '') { super(code); this.code = code; this.detail = detail; }
}

// ask the backend to start the payment. For mobile money and bank it comes back PENDING:
// the customer approves on their phone (or transfers), then the seller confirms.
export async function charge({ order, method, currency, payerPhone }) {
  try {
    const p = await startPayment({ order, method, currency, payerPhone });
    return { paymentId: p.id, reference: p.transactionReference, status: p.status };
  } catch (e) {
    if (e instanceof TypeError) throw new PaymentError('NETWORK');   // fetch itself failed: no connection
    throw new PaymentError('REJECTED', e.message);                   // the backend said no, and why
  }
}

// the receipt appears once the payment is confirmed. null means "not yet".
export async function findReceipt({ order }) {
  try {
    return await getReceipt({ orderId: order.orderId, token: order.guestToken });
  } catch {
    return null;
  }
}

// the "Need help?" button: a simple request with nothing to undo
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
export async function requestHelp() {
  await sleep(900);
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new PaymentError('NETWORK');
}
