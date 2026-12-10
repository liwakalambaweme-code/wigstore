// Everything the shop says to the backend about orders, payments and receipts lives here.
import { api } from './client';

// the order being paid is remembered for this tab, so a refresh on the payment page keeps working
const KEY = 'pendingOrder';
export function savePending(order) {
  try { sessionStorage.setItem(KEY, JSON.stringify(order)); } catch { /* ignore */ }
}
export function loadPending() {
  try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; }
}

// turns the chosen cart lines into an order (logged in, or as a guest)
export function createOrder({ user, lines, contact, location, notes }) {
  const body = {
    items: lines.map((i) => ({ wigId: i.wigId, quantity: i.quantity })),
    deliveryAddress: location, city: '', deliveryNotes: notes,
  };
  if (user) return api('/api/orders/direct', { method: 'POST', body });
  return api('/api/guest/orders', {
    method: 'POST',
    body: { ...body, name: contact.name, email: contact.email, phone: contact.phone },
  });
}

// asks the backend to start paying an order. A guest proves it is their order with the token.
export function startPayment({ order, method, currency, payerPhone }) {
  const base = { method, currency, payerPhone };
  if (order.guestToken) {
    return api(`/api/guest/orders/${order.orderId}/payments`, {
      method: 'POST', body: { ...base, token: order.guestToken },
    });
  }
  return api(`/api/orders/${order.orderId}/payments`, { method: 'POST', body: base });
}

// the receipt exists only after the payment is confirmed
export function getReceipt({ orderId, token }) {
  if (token) return api(`/api/guest/orders/${orderId}/receipt?token=${encodeURIComponent(token)}`);
  return api(`/api/orders/${orderId}/receipt`);
}

export const listMyReceipts = () => api('/api/receipts');
