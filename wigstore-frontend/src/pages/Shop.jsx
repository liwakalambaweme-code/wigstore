import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { usePrefs } from '../context/PrefsContext';
import { useCart } from '../context/CartContext';
import { LENGTH_TIERS } from '../config';
import { flyAlongArc, pulse } from '../utils/motion';
import Filters, { EMPTY_FILTERS } from '../components/Filters';
import Carousel from '../components/Carousel';
import Icon from '../components/Icon';
import Loader, { SkeletonCarousel } from '../components/Loader';

function toQuery(filters, tier, currency) {
  const params = new URLSearchParams({ currency });
  const merged = { ...filters };
  if (tier.key !== 'all') { merged.minLength = tier.min; merged.maxLength = tier.max; }
  Object.entries(merged).forEach(([k, v]) => { if (v !== '' && v != null) params.set(k, v); });
  return params.toString();
}

export default function Shop() {
  const { currency, money } = usePrefs();
  const { add, inWishlist, toggleWish } = useCart();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [tier, setTier] = useState(LENGTH_TIERS[0]);
  const [wigs, setWigs] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [active, setActive] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    api(`/api/wigs?${toQuery(filters, tier, currency)}`)
      .then((data) => { if (!cancelled) { setWigs(data); setStatus('ready'); } })
      .catch((e) => { if (!cancelled) { setError(e.message); setStatus('error'); } });
    return () => { cancelled = true; };
  }, [filters, tier, currency]);

  const onActive = useCallback((w) => setActive(w), []);
  const current = wigs.find((w) => w.id === active?.id) ?? wigs[0];

  function addToCart(e) {
    if (!current) return;
    add(current);
    const from = document.querySelector('.slide[data-focus="true"] img') ?? e.currentTarget;
    const cartTab = document.querySelector('[data-tab="Cart"]');
    flyAlongArc(from, cartTab, current.coverImageUrl ?? '', { size: 56 })
      .then(() => pulse(cartTab));
  }

  return (
    <>
      <p className="eyebrow reveal">Collection</p>
      <h1 className="reveal" style={{ '--i': 1 }}>The collection</h1>

      <div className="tiers reveal" style={{ '--i': 2 }} role="tablist" aria-label="Length">
        {LENGTH_TIERS.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={t.key === tier.key}
                  className="tier" onClick={() => setTier(t)}>
            {t.label}
            {t.key !== 'all' && <small>{t.max ? `${t.min}–${t.max}"` : `${t.min}"+`}</small>}
          </button>
        ))}
      </div>

      <div className="reveal" style={{ '--i': 3 }}>
        <Filters onApply={setFilters} />
      </div>

      {status === 'loading' && wigs.length === 0 && (
        <>
          <SkeletonCarousel />
          <Loader label="Loading the collection" />
        </>
      )}
      {status === 'error' && <p className="error" role="alert">{error}</p>}
      {status === 'ready' && wigs.length === 0 && <p>No wigs match those filters.</p>}

      {wigs.length > 0 && (
        <>
          <Carousel wigs={wigs} activeId={current?.id} onActive={onActive} />

          {current && (
            <section className="focus-panel">
              <div>
                <h2 className="focus-name">{current.name}</h2>
                <div className="focus-price">{money(current.priceUsd)}</div>
                <div className="wig-meta">
                  {current.lengthInches}" · {current.densityPercent}% · {current.color} ·{' '}
                  {current.hairType === 'NATURAL' ? 'Natural' : 'Synthetic'}
                </div>
                {current.description && <p className="focus-desc">{current.description}</p>}
              </div>
              <div className="focus-actions">
                <button className="btn" onClick={addToCart} disabled={current.stockQuantity === 0}>
                  {current.stockQuantity === 0 ? 'Sold out' : 'Add to cart'}
                </button>
                <button className="icon-btn heart" aria-pressed={inWishlist(current.id)}
                        aria-label="Wishlist" onClick={() => toggleWish(current)}>
                  <Icon name="heart" />
                </button>
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}