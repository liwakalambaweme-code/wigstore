import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import Icon from './Icon';

// the exit length is read from the CSS, so the numbers live in one place (tokens.css)
function exitMs(el) {
  const seconds = parseFloat(getComputedStyle(el).animationDuration);
  return Number.isFinite(seconds) ? seconds * 1000 : 0;
}

export default function Popover({ label, icon, align = 'right', children }) {
  const [phase, setPhase] = useState('closed');   // closed | open | closing
  const wrap = useRef(null);
  const trigger = useRef(null);
  const panel = useRef(null);
  const id = useId();

  const close = useCallback(() => setPhase((p) => (p === 'open' ? 'closing' : p)), []);

  // grow out of the trigger: tell the CSS where the trigger's centre is, relative to the panel
  useLayoutEffect(() => {
    if (phase !== 'open' || !panel.current || !trigger.current) return;
    const t = trigger.current.getBoundingClientRect();
    const p = panel.current.getBoundingClientRect();
    panel.current.style.setProperty('--ox', `${t.left + t.width / 2 - p.left}px`);
    panel.current.style.setProperty('--oy', `${t.top + t.height / 2 - p.top}px`);
  }, [phase]);

  // remove the panel once its (shorter) exit animation is done
  useEffect(() => {
    if (phase !== 'closing' || !panel.current) return;
    const timer = setTimeout(() => setPhase('closed'), exitMs(panel.current));
    return () => clearTimeout(timer);
  }, [phase]);

  // tap outside or press Escape to close
  useEffect(() => {
    if (phase !== 'open') return;
    const onDown = (e) => { if (!wrap.current?.contains(e.target)) close(); };
    const onKey = (e) => { if (e.key === 'Escape') { close(); trigger.current?.focus(); } };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [phase, close]);

  return (
    <div className="pop" ref={wrap}>
      <button
        ref={trigger} type="button" className="icon-btn"
        aria-label={label} aria-expanded={phase === 'open'} aria-controls={id}
        onClick={() => (phase === 'open' ? close() : setPhase('open'))}
      >
        <Icon name={icon} />
      </button>

      {phase !== 'closed' && (
        <div
          ref={panel} id={id} role="dialog" aria-label={label}
          className="pop-panel" data-align={align}
          data-state={phase === 'open' ? 'open' : 'closing'}
        >
          {children}
        </div>
      )}
    </div>
  );
}
