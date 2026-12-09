import { useCallback, useEffect, useRef } from 'react';

// A strip of wigs you slide sideways. The one in the middle is the focus:
// it grows to 1.2, the others shrink to 0.8 and fade. Tap one to bring it to the middle.
export default function Carousel({ wigs, activeId, onActive }) {
  const track = useRef(null);
  const drag = useRef(null);
  const raf = useRef(0);
  const justDragged = useRef(false);

  // which slide is closest to the middle of the strip?
  const pickNearest = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    let best = null, bestDist = Infinity;
    for (const slide of el.children) {
      const d = Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - mid);
      if (d < bestDist) { bestDist = d; best = slide; }
    }
    if (best) onActive(wigs[Number(best.dataset.index)]);
  }, [wigs, onActive]);

  const onScroll = () => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(pickNearest);
  };

  // a new list (filter changed) starts again from the first wig
  useEffect(() => {
    const el = track.current;
    if (el) el.scrollTo({ left: 0 });
    pickNearest();
  }, [wigs]); // eslint-disable-line react-hooks/exhaustive-deps

  function centre(slide) {
    const el = track.current;
    el.scrollTo({
      left: slide.offsetLeft + slide.offsetWidth / 2 - el.clientWidth / 2,
      behavior: 'smooth',
    });
  }

  // mouse users drag the strip like a finger would (touch already slides natively)
  const down = (e) => {
    if (e.pointerType !== 'mouse') return;
    drag.current = { x: e.clientX, left: track.current.scrollLeft, moved: false };
  };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 4) { d.moved = true; track.current.classList.add('dragging'); }
    if (d.moved) track.current.scrollLeft = d.left - dx;
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    const el = track.current;
    if (d?.moved) {
      // snap to the nearest slide once the mouse lets go
      el.classList.remove('dragging');
      const mid = el.scrollLeft + el.clientWidth / 2;
      let best = null, bestDist = Infinity;
      for (const slide of el.children) {
        const dist = Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - mid);
        if (dist < bestDist) { bestDist = dist; best = slide; }
      }
      if (best) centre(best);
      justDragged.current = true;               // swallow the click that follows a drag
      setTimeout(() => { justDragged.current = false; }, 0);
    }
  };

  return (
    <div
      className="carousel" ref={track} onScroll={onScroll}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up}
      role="listbox" aria-label="Wigs"
    >
      {wigs.map((w, i) => (
        <button
          key={w.id} type="button" role="option" aria-selected={w.id === activeId}
          className="slide" data-index={i} data-focus={w.id === activeId}
          onClick={(e) => {
            if (justDragged.current) return;
            centre(e.currentTarget);
          }}
        >
          {w.coverImageUrl
            ? <img src={w.coverImageUrl} alt={w.name} draggable="false" />
            : <span className="slide-empty">No photo yet</span>}
        </button>
      ))}
    </div>
  );
}