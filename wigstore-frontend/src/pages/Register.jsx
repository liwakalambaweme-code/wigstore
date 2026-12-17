import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PasswordField from '../components/PasswordField';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', phoneNumber: '', email: '', password: '', emailConsent: false });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel form-panel">
      <h1>Create account</h1>
      <p className="wig-meta">You can also check out without one.</p>
      <form className="form" onSubmit={submit}>
        <div className="field"><label htmlFor="name">Name</label>
          <input id="name" required autoComplete="name" pattern="[A-Za-z\u00C0-\u024F][A-Za-z\u00C0-\u024F '\-]*" title="Letters only (spaces, hyphens and apostrophes are fine)" value={form.name} onChange={set('name')} /></div>
        <div className="field"><label htmlFor="phone">Phone</label>
          <input id="phone" type="tel" required autoComplete="tel" inputMode="tel"
                 value={form.phoneNumber} onChange={set('phoneNumber')} /></div>
        <div className="field"><label htmlFor="email">Email</label>
          <input id="email" type="email" required autoComplete="email" pattern="[^@\s]+@[^@\s]+\.[A-Za-z]{2,}" title="Enter a full email address, like name@gmail.com" value={form.email} onChange={set('email')} /></div>
        <div className="field"><label htmlFor="password">Password (8 to 18 characters)</label>
          <PasswordField id="password" required minLength={8} maxLength={18} autoComplete="new-password"
                 value={form.password} onChange={set('password')} /></div>
        <label className="check-row">
          <input type="checkbox" checked={form.emailConsent}
                 onChange={(e) => setForm({ ...form, emailConsent: e.target.checked })} />
          Email me when new wigs arrive
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
      </form>
      <p>Already have one? <Link to="/login">Log in</Link></p>
    </section>
  );
}