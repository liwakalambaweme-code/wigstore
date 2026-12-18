import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { canWriteReview } from '../api/reviews';
import '../styles/tracker.css';

// Where each dot sits on the line (in %). There is a little empty space before the first dot.
const DOTS = [18, 50, 82];

// What the meter shows for each order status.
//   step = how many dots are lit, at = where the line is filled to, label = the only words shown
const STAGES = {
  PENDING:   { step: 0, at: 6,  label: null },                       // set below once we know about the payment
  PAID:      { step: 1, at: DOTS[0], label: 'Payment received' },
  SHIPPED:   { step: 2, at: DOTS[1], label: 'Shipped', sub: 'In transit' },
  DELIVERED: { step: 3, at: DOTS[2], label: 'Delivered' },
};

export default function OrderTracker({ order }) {
  const [processing, setProcessing] = useState(false);   // a payment has been sent and the seller has not confirmed it yet
  const [canReview, setCanReview] = useState(false);
  const [shown, setShown] = useState(false);              // false for the first frame, so the line fills in when it appears

  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // before the money is confirmed: has a payment been started?
  useEffect(() => {
    if (order.status !== 'PENDING') { setProcessing(false); return undefined; }
    let stop = false;
    api(`/api/orders/${order.id}/payments`)
      .then((list) => { if (!stop) setProcessing(list.some((p) => p.status === 'PENDING')); })
      .catch(() => { if (!stop) setProcessing(false); });
    return () => { stop = true; };
  }, [order.id, order.status]);

  // after delivery: invite a review (the server says whether this person may write one)
  useEffect(() => {
    if (order.status !== 'DELIVERED') { setCanReview(false); return undefined; }
    let stop = false;
    canWriteReview().then((ok) => { if (!stop) setCanReview(ok); });
    return () => { stop = true; };
  }, [order.status]);

  if (order.status === 'CANCELLED') {
    return <div className="tracker-cancelled">Cancelled</div>;
  }
  const stage = STAGES[order.status];
  if (!stage) return null;

  const label = order.status === 'PENDING' ? (processing ? 'Processing payment' : null) : stage.label;
  const labelAt = order.status === 'PENDING' ? null : stage.at;    // null = start of the line

  return (
    <>
      <div className="tracker" role="progressbar" aria-valuemin={0} aria-valuemax={3}
           aria-valuenow={stage.step} aria-valuetext={label ?? 'Not paid yet'}>
        <div className="tracker-track">
          <div className="tracker-fill" style={{ width: `${shown ? stage.at : 0}%` }} />
          {DOTS.map((left, i) => (
            <span key={left} className="tracker-dot" style={{ left: `${left}%` }}
                  data-reached={stage.step > i} aria-hidden="true" />
          ))}
        </div>
        <div className="tracker-label">
          {label && (
            <span key={label} className={labelAt === null ? 'at-start' : ''}
                  style={labelAt === null ? undefined : { left: `${labelAt}%` }}>
              <strong>{label}</strong>
              {stage.sub && <small>{stage.sub}</small>}
            </span>
          )}
        </div>
      </div>
      {order.status === 'DELIVERED' && canReview && (
        <p className="tracker-review">How was it? <Link to="/reviews">Write a review</Link></p>
      )}
    </>
  );
}
