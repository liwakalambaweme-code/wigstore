import { useState } from 'react';
import { api, tokenStore } from './api';

export default function Login({ onDone }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const res = await api('/api/auth/login', { method: 'POST', body: { email, password } });
      if (res.user.role !== 'ADMIN') {
        setError('Error: this console is for the master account only.');   // nothing is saved
      } else {
        tokenStore.set(res.token);
        onDone(res.user);
        return;
      }
    } catch (err) {
      setError(err instanceof TypeError ? 'Error: cannot reach the backend. Is it running?' : `Error: ${err.message}`);
    }
    setBusy(false);
  }

  return (
    <div className="login">
      <p className="eyebrow">Master console</p>
      <h1>Sign in</h1>
      <form onSubmit={submit}>
        <label>Email
          <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>Password
          <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <button className="primary" disabled={busy}>{busy ? <span className="spinner" aria-label="Signing in" /> : 'Sign in'}</button>
        <p className="error" role="alert" data-open={!!error}>{error}</p>
      </form>
    </div>
  );
}
