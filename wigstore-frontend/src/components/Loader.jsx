import { useEffect, useState } from 'react';

// A thin spinning ring. If waiting goes past a few seconds, a calm note appears under it.
export default function Loader({ label = 'Loading', slowAfterMs = 4000 }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), slowAfterMs);
    return () => clearTimeout(t);
  }, [slowAfterMs]);
  return (
    <div className="loader" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span className="loader-text">{slow ? 'Almost done. Fixing a network issue…' : label}</span>
    </div>
  );
}

// Empty rounded boxes where the wig photos will appear
export function SkeletonCarousel({ count = 3 }) {
  return (
    <div className="carousel skeleton-row" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="slide skeleton-slide" data-focus={i === 1 ? 'true' : 'false'} />
      ))}
    </div>
  );
}
