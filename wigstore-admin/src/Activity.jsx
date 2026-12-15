import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

const FILTERS = [['ALL', 'All'], ['ERROR', 'Errors'], ['WARNING', 'Warnings'], ['INFO', 'Info']];
const LABEL = { ERROR: 'Error', WARNING: 'Warning', INFO: 'Info' };
const when = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

// What the system wants the owner to know: failed bank rate, failed payments, unexpected server errors.
export default function Activity({ onSeen }) {
  const [events, setEvents] = useState(null);
  const [filter, setFilter] = useState('ALL');
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setFailed(false);
    const q = filter === 'ALL' ? '' : `?level=${filter}`;
    return api(`/api/admin/system-events${q}`).then(setEvents).catch(() => setFailed(true));
  }, [filter]);
  useEffect(() => { load(); }, [load]);

  async function run(job) {
    setBusy(true);
    setError('');
    try {
      await job();
      await load();
      onSeen?.();
    } catch (e) {
      setError(e instanceof TypeError ? 'Error: bad connection. Try again.' : `Error: ${e.message}`);
    }
    setBusy(false);
  }

  const unseen = (events ?? []).filter((e) => !e.seen).length;

  return (
    <section>
      <p className="eyebrow">Master console</p>
      <h1>Activity</h1>

      <div className="chips" role="tablist" aria-label="Filter">
        {FILTERS.map(([v, l]) => (
          <button key={v} role="tab" aria-selected={filter === v} onClick={() => setFilter(v)}>{l}</button>
        ))}
      </div>

      <button className="secondary" disabled={busy || unseen === 0}
              onClick={() => run(() => api('/api/admin/system-events/seen-all', { method: 'PUT' }))}>
        Mark everything as seen
      </button>
      <p className="error" role="alert" data-open={!!error}>{error}</p>

      {failed && <p>Error: could not load the log. <button className="link" onClick={load}>Try again</button></p>}
      {events && events.length === 0 && <p>Nothing here. When something goes wrong, it appears in this list.</p>}

      <ul className="cards">
        {(events ?? []).map((e) => (
          <li key={e.id} className="card event" data-level={e.level} data-seen={e.seen}>
            <div className="card-top">
              <span className="tag" data-level={e.level}>{LABEL[e.level] ?? e.level}</span>
              <span className="meta">{when(e.createdAt)}</span>
            </div>
            <strong>{e.source}</strong>
            <span>{e.message}</span>
            {!e.seen && (
              <button className="secondary" disabled={busy}
                      onClick={() => run(() => api(`/api/admin/system-events/${e.id}/seen`, { method: 'PUT' }))}>
                Mark as seen
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
