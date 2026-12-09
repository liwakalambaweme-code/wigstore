// Reviews, kept in this browser for now.
// ONLY the functions below talk to storage. When the backend is ready, change the
// insides of listReviews() and addReview() to fetch('/api/reviews') calls and
// nothing else in the app has to change.

const REVIEWS_KEY = 'reviews';
const PURCHASED_KEY = 'purchased';

function read() {
  try { return JSON.parse(localStorage.getItem(REVIEWS_KEY)) ?? []; } catch { return []; }
}

// "has this visitor bought something?"  Set when a payment succeeds.
export function hasPurchased() {
  try { return localStorage.getItem(PURCHASED_KEY) === '1'; } catch { return false; }
}
export function markPurchased() {
  try { localStorage.setItem(PURCHASED_KEY, '1'); } catch { /* ignore */ }
}

export async function listReviews() {
  return read().sort((a, b) => b.createdAt.localeCompare(a.createdAt));   // newest first
}

export async function addReview({ name, text }) {
  const cleanName = String(name ?? '').trim();
  const cleanText = String(text ?? '').trim();

  if (!hasPurchased()) throw new Error('Error: reviews can be written after a purchase.');
  if (cleanName.length < 2) throw new Error('Error: enter your full name.');
  if (cleanText.length < 10) throw new Error('Error: write a little more about your experience.');
  if (cleanText.length > 600) throw new Error('Error: keep it under 600 characters.');

  const review = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    name: cleanName.slice(0, 80),
    text: cleanText,
    createdAt: new Date().toISOString(),
  };
  localStorage.setItem(REVIEWS_KEY, JSON.stringify([...read(), review]));
  await new Promise((r) => setTimeout(r, 700));    // pretend network time, so the spinner is visible
  return review;
}