import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import Button from '../components/Button';
import { when } from './Receipt';
import '../styles/payment.css';
import '../styles/seller.css';
import Loader from '../components/Loader';

// A review the seller can hide (it disappears from the public page) or show again. Nothing is ever deleted.
function ReviewRow({ review, onChanged }) {
  const [state, setState] = useState({ status: 'idle', error: '' });

  async function toggle() {
    setState({ status: 'loading', error: '' });
    try {
      await api(`/api/reviews/${review.id}/${review.hidden ? 'show' : 'hide'}`, { method: 'PUT' });
      onChanged();
    } catch (e) {
      setState({ status: 'error', error: e instanceof TypeError ? 'Error: bad connection. Try again.' : `Error: ${e.message}` });
    }
  }

  return (
    <li className="order" data-hidden={review.hidden}>
      <p>{review.text}</p>
      <span className="order-contact"><strong>{review.name}</strong> · {when(review.createdAt)} · order {review.orderId}</span>
      {review.hidden && <span className="hidden-tag">Hidden from the public page</span>}
      <div className="order-actions">
        <Button variant="tertiary" status={state.status} error={state.error} onClick={toggle}>
          {review.hidden ? 'Show on the page' : 'Hide from the page'}
        </Button>
      </div>
    </li>
  );
}

export default function SellerReviews() {
  const [reviews, setReviews] = useState(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    api('/api/reviews/manage').then(setReviews).catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);

  if (failed) return <p>Error: could not load reviews. <button className="link" onClick={load}>Try again</button></p>;
  if (!reviews) return <Loader />;
  if (reviews.length === 0) return <p>No reviews yet. Customers can write one after a paid purchase.</p>;
  return (
    <ul className="orders">
      {reviews.map((r) => <ReviewRow key={r.id} review={r} onChanged={load} />)}
    </ul>
  );
}
