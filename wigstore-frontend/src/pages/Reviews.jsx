import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listReviews, canWriteReview } from '../api/reviews';
import ReviewForm from '../components/ReviewForm';
import Button from '../components/Button';
import '../styles/payment.css';
import '../styles/reviews.css';
import Loader from '../components/Loader';

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

export default function Reviews() {
  const navigate = useNavigate();
  const [reviews, setReviews] = useState(null);       // null = still loading
  const [writing, setWriting] = useState(false);
  const [canWrite, setCanWrite] = useState(false);   // the backend decides: a paid purchase without a review

  // loaded only when someone opens this page, never with the shop
  useEffect(() => {
    listReviews().then(setReviews).catch(() => setReviews([]));
    canWriteReview().then(setCanWrite);
  }, []);

  function posted(review) {
    setReviews((list) => [review, ...(list ?? [])]);
    setWriting(false);
    canWriteReview().then(setCanWrite);      // one review per purchase: the form closes until the next one
  }

  return (
    <section className="reviews-page">
      <p className="eyebrow reveal">Reviews</p>
      <h1 className="reveal" style={{ '--i': 1 }}>What our customers say</h1>

      <div className="review-write reveal" style={{ '--i': 2 }}>
        {canWrite ? (
          <>
            <Button variant={writing ? 'secondary' : 'primary'} onClick={() => setWriting(!writing)}>
              {writing ? 'Close' : 'Write a review'}
            </Button>
            <div className="review-formwrap" data-open={writing}>
              <div inert={!writing}>{writing && <ReviewForm onPosted={posted} />}</div>
            </div>
          </>
        ) : (
          <p className="review-note">Reviews can be written after you have made a purchase.</p>
        )}
      </div>

      {reviews === null && <Loader />}
      {reviews?.length === 0 && (
        <div className="review-empty">
          <p>No reviews yet.</p>
          <Button variant="secondary" onClick={() => navigate('/')}>Browse wigs</Button>
        </div>
      )}

      <ul className="review-list">
        {reviews?.map((r, n) => (
          <li key={r.id} className="review reveal" style={{ '--i': Math.min(n, 8) }}>
            <p className="review-text">{r.text}</p>
            <footer className="review-meta"><strong>{r.name}</strong><span>{formatDate(r.createdAt)}</span></footer>
          </li>
        ))}
      </ul>
    </section>
  );
}