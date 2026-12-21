import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import ZoomImage from './ZoomImage';
import ThumbStrip from './ThumbStrip';

const Chevron = ({ up }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={up ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} />
  </svg>
);

export default function Lightbox({ items, index, setIndex, title, onClose }) {
  const count = items.length;
  const current = items[index];
  const go = (step) => setIndex((index + step + count) % count);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') go(-1);
    };
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = before;
    };
  }, [index, count]);

  // Rendered on document.body so it always covers the whole screen
  return createPortal(
    <div
      className="fixed inset-0 z-[9998] bg-[#f7f7f7]/75"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 flex h-[88px] items-center justify-center">
        <span className="text-[15px] font-semibold text-slate-800">{index + 1}/{count}</span>
      </div>

      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute right-5 top-5 flex size-9 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-slate-800 hover:bg-black/5"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M5 5l14 14M19 5L5 19" />
        </svg>
      </button>

      {/* Tall white panel in the middle, thumbnails to its left */}
      <div className="absolute bottom-2 left-1/2 top-[88px] w-[min(600px,calc(100vw-24px))] -translate-x-1/2">
        <div className="absolute inset-0 bg-white">
          {current.type === 'image'
            ? <ZoomImage key={current.src} src={current.src} alt={title} zoom={2} className="absolute inset-0" />
            : <video key={current.src} src={current.src} controls playsInline preload="metadata" className="absolute inset-0 h-full w-full bg-black object-contain" />}

          {count > 1 && (
            <div className="absolute right-4 top-1/2 flex -translate-y-1/2 flex-col rounded-full bg-white shadow-[0_2px_12px_#0f172a30]">
              <button type="button" aria-label="Previous" onClick={() => go(-1)} className="flex size-10 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-slate-800 hover:bg-slate-100"><Chevron up /></button>
              <button type="button" aria-label="Next" onClick={() => go(1)} className="flex size-10 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-slate-800 hover:bg-slate-100"><Chevron /></button>
            </div>
          )}
        </div>

        <div className="absolute bottom-0 right-full top-0 mr-6 hidden min-[820px]:block min-[1100px]:mr-16">
          <ThumbStrip items={items} active={index} onPick={setIndex} size={73} fit="object-contain" />
        </div>
      </div>
    </div>,
    document.body
  );
}