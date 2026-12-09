import { useState } from 'react';
import Icon from './Icon';

export const EMPTY_FILTERS = {
  hairType: '', color: '', minPrice: '', maxPrice: '',
  minLength: '', maxLength: '', density: '',
};

const FIELDS = [
  { key: 'hairType', label: 'Hair type', kind: 'select' },
  { key: 'color', label: 'Colour', kind: 'text', placeholder: 'e.g. Black' },
  { key: 'minPrice', label: 'Min price (USD)', kind: 'number', mode: 'decimal' },
  { key: 'maxPrice', label: 'Max price (USD)', kind: 'number', mode: 'decimal' },
  { key: 'minLength', label: 'Min length (in)', kind: 'number', mode: 'numeric' },
  { key: 'maxLength', label: 'Max length (in)', kind: 'number', mode: 'numeric' },
  { key: 'density', label: 'Density (%)', kind: 'number', mode: 'numeric' },
];

export default function Filters({ onApply }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(EMPTY_FILTERS);
  const set = (key) => (e) => setF({ ...f, [key]: e.target.value });

  function submit(e) {
    e.preventDefault();
    onApply(f);
  }
  function reset() {
    setF(EMPTY_FILTERS);
    onApply(EMPTY_FILTERS);
  }

  return (
    <section className="filters">
      <button
        type="button" className="filter-toggle"
        aria-expanded={open} aria-controls="filter-panel"
        onClick={() => setOpen(!open)}
      >
        <Icon name="filter" size={20} />
        Filters
        <Icon name="chevron" size={18} className="chev" />
      </button>

      <div id="filter-panel" className="collapse" data-open={open}>
        <form onSubmit={submit} inert={!open}>
          <div className="filter-grid">
            {FIELDS.map((field, i) => (
              <div className="field" key={field.key} style={{ '--i': i }}>
                <label htmlFor={field.key}>{field.label}</label>
                {field.kind === 'select' ? (
                  <select id={field.key} value={f[field.key]} onChange={set(field.key)}>
                    <option value="">Any</option>
                    <option value="NATURAL">Natural</option>
                    <option value="SYNTHETIC">Synthetic</option>
                  </select>
                ) : (
                  <input
                    id={field.key} type={field.kind} min={field.kind === 'number' ? '0' : undefined}
                    inputMode={field.mode} placeholder={field.placeholder}
                    value={f[field.key]} onChange={set(field.key)}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="filter-actions">
            <button className="btn" type="submit">Apply</button>
            <button className="btn secondary" type="button" onClick={reset}>Clear</button>
          </div>
        </form>
      </div>
    </section>
  );
}
