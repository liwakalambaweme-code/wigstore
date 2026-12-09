import { useEffect, useRef } from 'react';
import Icon from './Icon';
import { reducedMotion } from '../utils/motion';

export default function Knob({ label, options, value, onChange, iconOnly = false }) {
  const thumb = useRef(null);
  const index = options.findIndex((o) => o.value === value);
  const prev = useRef(index);

  // the position is CSS (ease in-out); the 12% stretch is added here while it travels
  useEffect(() => {
    const from = prev.current;
    prev.current = index;
    if (from === index || !thumb.current || reducedMotion()) return;

    // anchor at the trailing edge, so the leading edge reaches ahead of the body
    thumb.current.style.transformOrigin = index > from ? 'left center' : 'right center';
    thumb.current.animate(
      [{ scale: '1 1' }, { scale: '1.12 1', offset: 0.5 }, { scale: '1 1' }],
      { duration: 360, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' }
    );
  }, [index]);

  return (
    <div className="knob" role="radiogroup" aria-label={label} style={{ '--n': options.length, '--i': index }}>
      <span className="knob-thumb" ref={thumb} aria-hidden="true" />
      {options.map((o) => (
        <button
          key={o.value} type="button" role="radio"
          aria-checked={o.value === value}
          className="knob-opt"
          onClick={(e) => onChange(o.value, e.currentTarget)}
        >
          {o.icon && <Icon name={o.icon} size={18} />}
          {iconOnly ? <span className="sr-only">{o.label}</span> : o.label}
        </button>
      ))}
    </div>
  );
}
