import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { addReview } from '../api/reviews';
import Button from './Button';
import '../styles/payment.css';

// A guest gives their full name. A logged-in customer's name is filled in for them.
export default function ReviewForm({ onPosted }) {
  const { user } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [text, setText] = useState('');
  const [status, setStatus] = useState('idle');   // idle | loading | success | error
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setStatus('loading');
    setError('');
    try {
      const review = await addReview({ name, text });
      setStatus('success');
      setTimeout(() => onPosted(review), 900);     // let the check show before the form closes
    } catch (err) {
      setError(err.message);
      setStatus('error');
    }
  }

  const locked = status === 'loading' || status === 'success';

  return (
    <form className="form review-form" onSubmit={submit}>
      <div className="field">
        <label htmlFor="rname">Full name</label>
        <input id="rname" autoComplete="name" value={name} readOnly={locked}
               onChange={(e) => { setName(e.target.value); setError(''); }} />
      </div>
      <div className="field">
        <label htmlFor="rtext">Your experience</label>
        <textarea id="rtext" rows="5" maxLength={600} value={text} readOnly={locked}
                  onChange={(e) => { setText(e.target.value); setError(''); }}
                  placeholder="Tell us about the wig and how it was working with us" />
        <small className="count">{text.length}/600</small>
      </div>
      <Button type="submit" status={status} error={status === 'error' ? error : ''} locked={locked}>
        Post review
      </Button>
    </form>
  );
}