import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

const when = (iso) => (iso ? new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '');

// Exchange rate: normally automatic (Bank of Zambia). Typing a rate by hand is only possible
// while the automatic source is failing; otherwise the form stays locked.
export default function Rate() {
  const [status, setStatus] = useState(undefined);   // undefined = loading
  const [loadError, setLoadError] = useState('');
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const load = useCallback((retry = false) => {
    setLoadError('');
    if (retry) setBusy('retry');
    return api(`/api/admin/exchange-rate${retry ? '?retry=true' : ''}`)
      .then(setStatus)
      .catch((e) => setLoadError(e instanceof TypeError ? 'Error: cannot reach the backend.' : `Error: ${e.message}`))
      .finally(() => setBusy(''));
  }, []);
  useEffect(() => { load(); }, [load]);

  const number = Number(value);
  const valid = value.trim() !== '' && Number.isFinite(number) && number > 0;
  const manualAllowed = status?.manualAllowed === true;

  async function save() {
    if (!valid || busy || !manualAllowed) return;
    setBusy('save');
    setError('');
    setSaved(false);
    try {
      await api('/api/exchange-rate', { method: 'PUT', body: { usdToZmw: number } });
      setValue('');
      setSaved(true);
      await load();
    } catch (e) {
      setError(e instanceof TypeError ? 'Error: bad connection. Try again.' : `Error: ${e.message}`);
      load();     // the bank may have come back: show the real state
    }
    setBusy('');
  }

  return (
    <section>
      <p className="eyebrow">Master console</p>
      <h1>Exchange rate</h1>

      {status === undefined && !loadError && <p>Loading…</p>}
      {loadError && <p>{loadError} <button className="link" onClick={() => load()}>Try again</button></p>}

      {status && (
        <>
          <div className="card">
            <span className="meta">Rate customers see (kwacha for $1)</span>
            <strong className="big">{status.rate ? Number(status.rate).toFixed(2) : 'None yet'}</strong>
            {status.rate > 0 && <span className="meta">Example: $36 shows as K{(36 * status.rate).toFixed(2)}</span>}
            {status.source && <span className="meta">Source: {status.source}</span>}
            {status.fetchedAt && <span className="meta">Updated: {when(status.fetchedAt)}</span>}
            <span className="tag" data-ok={status.automaticWorking}>
              {status.automaticWorking ? 'Automatic rate is working' : 'Automatic rate is not working'}
            </span>
          </div>

          {status.automaticWorking ? (
            <p className="note">
              The rate updates by itself from the Bank of Zambia (every 10 minutes while the shop is in use, and at
              every payment). Typing a rate by hand is locked while this works.
            </p>
          ) : (
            <p className="note">
              The Bank of Zambia rate could not be fetched{status.lastError ? `: ${status.lastError}` : ''}. Customers
              are seeing the last known rate. You can set a rate by hand below until the bank comes back; the shop
              tries the bank again every minute and switches back by itself.
            </p>
          )}

          <button className="secondary" disabled={busy === 'retry'} onClick={() => load(true)}>
            {busy === 'retry' ? <span className="spinner" aria-label="Checking" /> : 'Check the bank again'}
          </button>

          <form className="rate-form" onSubmit={(e) => { e.preventDefault(); save(); }}>
            <label>Rate by hand (kwacha for $1)
              <input inputMode="decimal" placeholder={manualAllowed ? 'for example 23.40' : 'locked while the bank works'}
                     disabled={!manualAllowed} value={value}
                     onChange={(e) => { setValue(e.target.value.replace(',', '.')); setSaved(false); }} />
            </label>
            {valid && manualAllowed && <span className="meta">Preview: $36 → K{(36 * number).toFixed(2)}</span>}
            {value.trim() !== '' && !valid && <p className="error" role="alert" data-open="true">Enter a number above zero.</p>}
            <button className="primary" disabled={!manualAllowed || !valid || !!busy}>
              {busy === 'save' ? <span className="spinner" aria-label="Saving" /> : 'Save rate by hand'}
            </button>
            {saved && <p className="meta" role="status">Saved. Customers now see this rate until the bank is back.</p>}
            <p className="error" role="alert" data-open={!!error}>{error}</p>
          </form>
        </>
      )}
    </section>
  );
}
