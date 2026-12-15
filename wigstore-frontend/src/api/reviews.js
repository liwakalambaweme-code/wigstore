// Reviews live on the server now (table "reviews"). Only these functions talk to it.
// A review can only be written for a paid purchase, one review per purchase.
import { api, tokenStore } from './client';

const PURCHASE_KEY = 'purchase';

// Remembered after a successful payment so a visitor WITHOUT an account can still review that purchase.
// The secret token proves to the backend that it really is their order.
export function markPurchased(order) {
  try {
    localStorage.setItem(PURCHASE_KEY, JSON.stringify({
      orderId: order?.orderId ?? null,
      guestToken: order?.guestToken ?? null,
    }));
  } catch { /* ignore */ }
}

function savedPurchase() {
  try { return JSON.parse(localStorage.getItem(PURCHASE_KEY)); } catch { return null; }
}

const isLoggedIn = () => Boolean(tokenStore.get());

// "may this visitor write a review right now?" The backend decides.
export async function canWriteReview() {
  try {
    if (isLoggedIn()) {
      return (await api('/api/reviews/eligibility')).canWrite === true;
    }
    const p = savedPurchase();
    if (!p?.orderId || !p?.guestToken) return false;
    const res = await api(`/api/guest/reviews/eligibility?orderId=${p.orderId}&token=${encodeURIComponent(p.guestToken)}`);
    return res.canWrite === true;
  } catch {
    return false;
  }
}

export async function listReviews() {
  return api('/api/reviews');     // newest first
}

export async function addReview({ name, text }) {
  const cleanName = String(name ?? '').trim();
  const cleanText = String(text ?? '').trim();
  if (cleanName.length < 2) throw new Error('Error: enter your full name.');
  if (cleanText.length < 10) throw new Error('Error: write a little more about your experience.');
  if (cleanText.length > 600) throw new Error('Error: keep it under 600 characters.');

  try {
    if (isLoggedIn()) {
      return await api('/api/reviews', { method: 'POST', body: { name: cleanName, text: cleanText } });
    }
    const p = savedPurchase();
    if (!p?.orderId || !p?.guestToken) throw new Error('Reviews can be written after a purchase.');
    return await api('/api/guest/reviews', {
      method: 'POST',
      body: { orderId: p.orderId, token: p.guestToken, name: cleanName, text: cleanText },
    });
  } catch (e) {
    throw new Error(e instanceof TypeError ? 'Error: bad connection. Try again.' : `Error: ${e.message}`);
  }
}
