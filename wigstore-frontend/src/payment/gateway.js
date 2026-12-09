// A pretend payment provider. Every call takes a while and can fail, like the real thing will.
// When you connect the real API, keep these function names and replace the insides.
//
// Test numbers (type them in the mobile money number box):
//   ends in 000  -> "invalid details"            (fails at the charge)
//   ends in 111  -> "bad connection"             (fails at the charge)
//   ends in 222  -> money is taken, then the confirmation fails, so it is refunded
//   anything else -> succeeds

export class PaymentError extends Error {
  constructor(code) { super(code); this.code = code; }
}

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('Cancelled', 'AbortError'));
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(t);
      reject(new DOMException('Cancelled', 'AbortError'));
    }, { once: true });
  });
}

const last3 = (details) => String(details.account ?? '').replace(/\D/g, '').slice(-3);

// step 1: lock the order so nobody (not even a second tab) can pay for it twice
export async function reserve({ orderId, key, signal }) {
  await sleep(600, signal);
  return { reservationId: `res-${orderId}-${key.slice(0, 6)}` };
}
export async function release({ reservationId }) {
  await sleep(200);
  console.info('[gateway] released', reservationId);
}

// step 2: take the money
export async function charge({ amount, details, key, signal }) {
  await sleep(1100, signal);
  const end = last3(details);
  if (end === '000') throw new PaymentError('INVALID_DETAILS');
  if (end === '111') throw new PaymentError('NETWORK');
  return { chargeId: `chg-${key.slice(0, 6)}`, amount };
}
export async function refund({ chargeId }) {
  await sleep(300);
  console.info('[gateway] refunded', chargeId);
}

// step 3: tell the shop the order is paid
export async function confirm({ orderId, details, signal }) {
  await sleep(700, signal);
  if (last3(details) === '222') throw new PaymentError('CONFIRM_FAILED');
  return { orderId, status: 'PAID' };
}

// the "Need help?" button: a simple request with nothing to undo
export async function requestHelp() {
  await sleep(900);
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new PaymentError('NETWORK');
}
