import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { listMyReceipts } from '../api/orders';
import { useAuth } from '../context/AuthContext';
import { formatMoney } from '../utils/money';
import { METHOD_LABEL, when } from './Receipt';
import '../styles/receipt.css';

// a logged-in customer's receipts, newest first
export default function Receipts() {
  const { user, ready } = useAuth();
  const [list, setList] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (user) listMyReceipts().then(setList).catch(() => setFailed(true));
  }, [user]);

  if (!ready) return null;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <section className="receipt-page">
      <h1>Your receipts</h1>
      {failed && <p>Error: could not load your receipts. Try again.</p>}
      {list && list.length === 0 && <p>No receipts yet. A receipt appears once a payment is confirmed.</p>}
      <ul className="receipt-list">
        {list?.map((r) => (
          <li key={r.id}>
            <Link to={`/receipt/${r.orderId}`}>
              <span className="receipt-item">
                {r.receiptNumber}
                <small>{when(r.issuedAt)} · {METHOD_LABEL[r.paymentMethod] ?? r.paymentMethod}</small>
              </span>
              <strong>{formatMoney(r.totalUsd, 'USD')}</strong>
            </Link>
          </li>
        ))}
      </ul>
      <Link className="btn secondary" to="/account">Back to account</Link>
    </section>
  );
}
