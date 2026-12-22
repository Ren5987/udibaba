import { useMemo, useState } from 'react';
import { mediaOf } from './Gallery';
import ZoomImage from './ZoomImage';
import Lightbox from './Lightbox';
import ThumbStrip from './ThumbStrip';

const arrow = 'absolute top-1/2 z-10 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-0 bg-white/95 p-0 text-2xl text-slate-700 shadow-[0_2px_10px_#0f172a30] hover:bg-white';

export default function ProductGallery({ product }) {
  const items = useMemo(() => {
    const { images, videos } = mediaOf(product);
    return [
      ...images.map((src) => ({ type: 'image', src })),
      ...videos.map((src) => ({ type: 'video', src })),
    ];
  }, [product]);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);

  if (!items.length) {
    return (
      <div className="flex aspect-square w-full items-center justify-center rounded-xl bg-slate-100 text-slate-400">
        No photo
      </div>
    );
  }

  const at = Math.min(index, items.length - 1);
  const current = items[at];
  const go = (step) => setIndex((at + step + items.length) % items.length);
  const firstVideo = items.findIndex((i) => i.type === 'video');

  return (
    <div className="min-w-0">
      <div className="flex gap-3">
        <ThumbStrip items={items} active={at} onPick={setIndex} size={64} hoverSelect />

        {/* Big image: hover to zoom at the cursor, click to open the viewer */}
        <div className="relative aspect-square min-w-0 flex-1 overflow-hidden rounded-xl bg-slate-100">
          {current.type === 'image'
            ? <ZoomImage
                key={current.src}
                src={current.src}
                alt={product.title}
                zoom={2.4}
                className="absolute inset-0"
                onClick={() => setOpen(true)}
              />
            : <>
                <video key={current.src} src={current.src} muted  controls playsInline  preload="metadata" className="absolute inset-0 h-full w-full bg-black object-contain" />
                <button
                  type="button"
                  onClick={() => setOpen(true)}
                  className="absolute right-2 top-2 z-10 cursor-pointer rounded-md border-0 bg-black/65 px-2.5 py-1 text-xs font-semibold text-white hover:bg-black/80"
                >
                  ⤢ View larger
                </button>
              </>}

          {items.length > 1 && (<>
            <button type="button" aria-label="Previous" onClick={() => go(-1)} className={`${arrow} left-2`}>‹</button>
            <button type="button" aria-label="Next" onClick={() => go(1)} className={`${arrow} right-2`}>›</button>
          </>)}
        </div>
      </div>

      {firstVideo !== -1 && (
        <div className="mx-auto mt-3 flex w-fit gap-1 rounded-xl bg-slate-100 p-1">
          {[['Photos', 0, current.type === 'image'], ['Video', firstVideo, current.type === 'video']].map(([label, to, on]) => (
            <button
              key={label}
              type="button"
              onClick={() => setIndex(to)}
              className={`cursor-pointer rounded-lg border-0 px-5 py-1.5 text-sm font-semibold ${on ? 'bg-white text-[#102a43] shadow' : 'bg-transparent text-slate-600'}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {open && <Lightbox items={items} index={at} setIndex={setIndex} title={product.title} onClose={() => setOpen(false)} />}
    </div>
  );
}