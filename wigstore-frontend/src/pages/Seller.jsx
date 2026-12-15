import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { usePrefs } from '../context/PrefsContext';
import { formatMoney } from '../utils/money';
import Button from '../components/Button';
import { METHOD_LABEL, when } from './Receipt';
import SellerWigs from './SellerWigs';
import SellerReviews from './SellerReviews';
import '../styles/payment.css';
import '../styles/seller.css';

const STATUSES = ['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const LABEL = { PENDING: 'Waiting', PAID: 'Paid', SHIPPED: 'Shipped', DELIVERED: 'Delivered', CANCELLED: 'Cancelled' };

// a button that runs one job: spinner while it works, a check when done, the error underneath if it fails
function Action({ variant = 'secondary', run, children }) {
  const [state, setState] = useState({ status: 'idle', error: '' });
  async function click() {
    setState({ status: 'loading', error: '' });
    try {
      await run();
      setState({ status: 'success', error: '' });
    } catch (e) {
      setState({ status: 'error', error: e instanceof TypeError ? 'Error: bad connection. Try again.' : `Error: ${e.message}` });
    }
  }
  return <Button variant={variant} status={state.status} error={state.error} onClick={click}>{children}</Button>;
}

function OrderCard({ order, onChanged }) {
  const { money } = usePrefs();
  const next = { PAID: ['SHIPPED', 'Mark as shipped'], SHIPPED: ['DELIVERED', 'Mark as delivered'] }[order.status];

  // confirming the money arrived: find this order's waiting payment, then confirm it (this issues the receipt)
  async function confirmPayment() {
    const payments = await api(`/api/orders/${order.id}/payments`);
    const waiting = payments.filter((p) => p.status === 'PENDING').at(-1);
    if (!waiting) throw new Error('No payment request yet. The customer has not chosen how to pay.');
    await api(`/api/payments/${waiting.id}/confirm`, { method: 'PUT' });
    setTimeout(onChanged, 700);                       // let the check show before the card leaves the list
  }
  const setStatus = (status) => async () => {
    await api(`/api/orders/${order.id}/status`, { method: 'PUT', body: { status } });
    setTimeout(onChanged, 700);
  };

  return (
    <li className="order">
      <div className="order-top">
        <strong>Order #{order.id}</strong>
        <span className="wig-meta">{when(order.createdAt)}</span>
      </div>
      <div>{order.customerName}</div>
      <div className="wig-meta order-contact">
        {order.customerPhone}{order.customerEmail ? ` · ${order.customerEmail}` : ''}
      </div>
      {order.deliveryAddress && <div className="wig-meta order-contact">{order.deliveryAddress}</div>}
      {order.deliveryNotes && <div className="wig-meta order-contact">Note: {order.deliveryNotes}</div>}
      <ul className="order-items">
        {order.items.map((i) => (
          <li key={i.wigId}><span>{i.quantity} × {i.wigName}</span><span>{money(i.unitPriceUsd * i.quantity)}</span></li>
        ))}
      </ul>
      <div className="order-total"><span>Total</span><strong>{money(order.totalUsd)}</strong></div>

      <div className="order-actions">
        {order.status === 'PENDING' && <Action variant="primary" run={confirmPayment}>Confirm payment received</Action>}
        {next && <Action variant="primary" run={setStatus(next[0])}>{next[1]}</Action>}
        {(order.status === 'PENDING' || order.status === 'PAID') && (
          <Action variant="tertiary" run={setStatus('CANCELLED')}>Cancel order</Action>
        )}
      </div>
    </li>
  );
}

function Orders() {
  const [status, setStatus] = useState('PENDING');
  const [orders, setOrders] = useState(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    api(`/api/orders/manage?status=${status}`).then(setOrders).catch(() => setFailed(true));
  }, [status]);
  useEffect(() => { setOrders(null); load(); }, [load]);

  return (
    <>
      <div className="seller-chips" role="tablist" aria-label="Order status">
        {STATUSES.map((s) => (
          <button key={s} role="tab" aria-selected={s === status} onClick={() => setStatus(s)}>{LABEL[s]}</button>
        ))}
      </div>
      {failed && <p>Error: could not load orders. <button className="link-btn" onClick={load}>Try again</button></p>}
      {orders && orders.length === 0 && <p>No {LABEL[status].toLowerCase()} orders.</p>}
      <ul className="orders">
        {orders?.map((o) => <OrderCard key={`${o.id}-${o.status}`} order={o} onChanged={load} />)}
      </ul>
    </>
  );
}

function Receipts() {
  const [list, setList] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { api('/api/receipts/manage').then(setList).catch(() => setFailed(true)); }, []);
  return (
    <>
      {failed && <p>Error: could not load receipts. Try again.</p>}
      {list && list.length === 0 && <p>No receipts yet. A receipt appears when a payment is confirmed.</p>}
      <ul className="orders">
        {list?.map((r) => (
          <li key={r.id} className="order">
            <div className="order-top"><strong>{r.receiptNumber}</strong><span className="wig-meta">{when(r.issuedAt)}</span></div>
            <div>{r.customerName}</div>
            <div className="wig-meta order-contact">Order #{r.orderId} · {METHOD_LABEL[r.paymentMethod] ?? r.paymentMethod}</div>
            <div className="order-total">
              <span>{r.currencyPaid === 'ZMW' ? `Paid ${formatMoney(r.amountPaid, 'ZMW')}` : 'Paid in USD'}</span>
              <strong>{formatMoney(r.totalUsd, 'USD')}</strong>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function Seller() {
  const { user, ready } = useAuth();
  const [tab, setTab] = useState('orders');

  if (!ready) return null;
  // only a convenience: the backend refuses these calls for anyone who is not seller or admin
  if (!user || !['SELLER', 'ADMIN'].includes(user.role)) return <Navigate to="/" replace />;

  return (
    <section className="seller">
      <p className="eyebrow">Seller</p>
      <h1>{{ orders: 'Orders', wigs: 'Wigs', receipts: 'Receipts', reviews: 'Reviews' }[tab]}</h1>
      <div className="seller-chips main" role="tablist" aria-label="Seller sections">
        <button role="tab" aria-selected={tab === 'orders'} onClick={() => setTab('orders')}>Orders</button>
        <button role="tab" aria-selected={tab === 'wigs'} onClick={() => setTab('wigs')}>Wigs</button>
        <button role="tab" aria-selected={tab === 'receipts'} onClick={() => setTab('receipts')}>Receipts</button>
        <button role="tab" aria-selected={tab === 'reviews'} onClick={() => setTab('reviews')}>Reviews</button>
      </div>
      {tab === 'orders' && <Orders />}
      {tab === 'wigs' && <SellerWigs />}
      {tab === 'receipts' && <Receipts />}
      {tab === 'reviews' && <SellerReviews />}
      <Link className="btn secondary" to="/account">Back to account</Link>
    </section>
  );
}
