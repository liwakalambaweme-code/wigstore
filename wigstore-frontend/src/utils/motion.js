export const reducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Colour change as a circular mask growing out of the thing that was tapped.
// Browsers without View Transitions just swap instantly.
export function revealFrom(originEl, change) {
  if (!document.startViewTransition || reducedMotion()) { change(); return; }

  const r = originEl?.getBoundingClientRect();
  const x = r ? r.left + r.width / 2 : window.innerWidth / 2;
  const y = r ? r.top + r.height / 2 : 0;
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  const transition = document.startViewTransition(change);
  transition.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 640, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    })
    .catch(() => {});
}

// Success pulse: a soft ring that spreads out of the element
export function pulse(el) {
  if (!el) return;
  el.classList.remove('pulse');
  void el.offsetWidth;                       // restart the animation if it is already running
  el.classList.add('pulse');
  el.addEventListener('animationend', () => el.classList.remove('pulse'), { once: true });
}

// A small picture that travels along a curved path from one element to another.
// One easing (in-out) along a real curve, so the movement is an arc, not a straight line.
export function flyAlongArc(fromEl, toEl, imageSrc, { size = 56, duration = 650 } = {}) {
  if (!fromEl || !toEl || reducedMotion()) return Promise.resolve();

  const a = fromEl.getBoundingClientRect();
  const b = toEl.getBoundingClientRect();
  const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2;
  const x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
  const lift = Math.max(80, Math.hypot(x1 - x0, y1 - y0) * 0.35);
  const cx = (x0 + x1) / 2;
  const cy = Math.min(y0, y1) - lift;        // control point above both ends bends the path

  const ghost = document.createElement('img');
  ghost.src = imageSrc;
  Object.assign(ghost.style, {
    position: 'fixed', left: '0', top: '0',
    width: `${size}px`, height: `${size}px`,
    objectFit: 'cover', borderRadius: '50%', pointerEvents: 'none', zIndex: '100',
    offsetPath: `path('M ${x0} ${y0} Q ${cx} ${cy} ${x1} ${y1}')`,
    offsetRotate: '0deg',
  });
  document.body.appendChild(ghost);

  const flight = ghost.animate(
    [
      { offsetDistance: '0%', scale: 1, opacity: 1 },
      { offsetDistance: '100%', scale: 0.35, opacity: 0.4 },
    ],
    { duration, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' }
  );
  return flight.finished.finally(() => ghost.remove());
}
