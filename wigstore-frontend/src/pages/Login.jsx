import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PasswordField from '../components/PasswordField';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  // a message left for this page, e.g. "your account is scheduled for deletion"
  const [notice] = useState(() => {
    try { return sessionStorage.getItem('la-notice') || ''; } catch { return ''; }
  });
  useEffect(() => {
    try { sessionStorage.removeItem('la-notice'); } catch { /* ignore */ }
  }, []);
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(form.email, form.password);
      let restored = false;
      try { restored = !!sessionStorage.getItem('la-restored'); } catch { /* ignore */ }
      navigate(restored ? '/account' : '/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel form-panel">
      <h1>Log in</h1>
      {notice && <p role="status">{notice}</p>}
      <form className="form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" required
                 value={form.email} onChange={set('email')} />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <PasswordField id="password" autoComplete="current-password" required
                 value={form.password} onChange={set('password')} />
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
      <p>New here? <Link to="/register">Create an account</Link></p>
    </section>
  );
}
