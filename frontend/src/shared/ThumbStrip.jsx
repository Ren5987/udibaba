import { useEffect, useRef, useState } from 'react';

// Vertical thumbnail list. Hover the arrow at the bottom and it scrolls down, hover the one at the top and it scrolls up.
export default function ThumbStrip({ items, active, onPick, size = 64, hoverSelect = false, fit = 'object-cover' }) {
  const box = useRef(null);
  const raf = useRef(0);
  const [edge, setEdge] = useState({ up: false, down: false });

  const measure = () => {
    const el = box.current;
    if (!el) return;
    const up = el.scrollTop > 2;
    const down = el.scrollTop + el.clientHeight < el.scrollHeight - 2;
    setEdge((old) => (old.up === up && old.down === down ? old : { up, down }));
  };

  useEffect(() => {
    measure();
    const watcher = new ResizeObserver(measure);
    if (box.current) watcher.observe(box.current);
    return () => { watcher.disconnect(); cancelAnimationFrame(raf.current); };
  }, [items.length]);

  // keep the selected thumbnail visible
  useEffect(() => {
    const c = box.current;
    const el = c?.querySelector('[data-active="true"]');
    if (!c || !el) return;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (top < c.scrollTop) c.scrollTo({ top: top - 8, behavior: 'smooth' });
    else if (bottom > c.scrollTop + c.clientHeight) c.scrollTo({ top: bottom - c.clientHeight + 8, behavior: 'smooth' });
  }, [active]);

  const stop = () => cancelAnimationFrame(raf.current);
  const run = (dir) => {
    stop();
    const tick = () => {
      const el = box.current;
      if (!el) return;
      const before = el.scrollTop;
      el.scrollTop += dir * 5;
      if (el.scrollTop !== before) raf.current = requestAnimationFrame(tick);
    };
    tick();
  };

  const band = (dir) => (
    <button
      type="button"
      aria-label={dir < 0 ? 'Scroll up' : 'Scroll down'}
      onMouseEnter={() => run(dir)}
      onMouseLeave={stop}
      onClick={() => box.current?.scrollBy({ top: dir * box.current.clientHeight * 0.8, behavior: 'smooth' })}
      className={`absolute inset-x-0 z-10 flex h-10 cursor-pointer justify-center border-0 bg-transparent p-0 ${dir < 0 ? 'top-0 items-start pt-1' : 'bottom-0 items-end pb-1'}`}
    >
      <span className="flex size-7 items-center justify-center rounded-full bg-white text-slate-700 shadow-[0_2px_8px_#0f172a40]">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={dir < 0 ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} />
        </svg>
      </span>
    </button>
  );

  return (
    <div className="relative flex-none" style={{ width: size }}>
      <div
        ref={box}
        onScroll={measure}
        className="absolute inset-0 flex flex-col gap-2.5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item, i) => (
          <button
            key={item.src}
            type="button"
            data-active={i === active}
            aria-label={`Show ${item.type} ${i + 1}`}
            onClick={() => onPick(i)}
            onMouseEnter={hoverSelect ? () => onPick(i) : undefined}
            style={{ width: size, height: size }}
            className={`relative flex-none cursor-pointer overflow-hidden rounded-lg border-2 border-solid bg-white p-0 ${i === active ? 'border-slate-900' : 'border-transparent'}`}
          >
            {item.type === 'image'
              ? <img src={item.src} alt="" className={`block h-full w-full ${fit}`} />
              : <>
                  <video src={`${item.src}#t=0.1`} muted preload="metadata" className="pointer-events-none block h-full w-full object-cover" />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-xs text-white">▶</span>
                </>}
          </button>
        ))}
      </div>
      {edge.up && band(-1)}
      {edge.down && band(1)}
    </div>
  );
}