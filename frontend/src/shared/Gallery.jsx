import { useState } from 'react';

// Works with new products (images and videos lists) and old ones (a single image)
export const mediaOf = (p = {}) => ({
  images: p.images?.length ? p.images : p.image ? [p.image] : [],
  videos: p.videos || [],
});

export default function Gallery({ product, ratio = 'aspect-[4/3]' }) {
  const { images, videos } = mediaOf(product);
  const items = [
    ...images.map((src) => ({ type: 'image', src })),
    ...videos.map((src) => ({ type: 'video', src })),
  ];
  const [index, setIndex] = useState(0);

  if (!items.length) {
    return (
      <div className={`${ratio} box-border flex w-full items-center justify-center rounded-lg bg-slate-100 text-sm text-slate-400`}>
        No photo
      </div>
    );
  }

  const at = Math.min(index, items.length - 1);
  const current = items[at];
  const go = (step) => setIndex((at + step + items.length) % items.length);
  const arrow = 'absolute top-1/2 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-0 bg-white/90 p-0 text-lg text-slate-700 shadow hover:bg-white';

  return (
    <div className="w-full">
      <div className={`relative ${ratio} w-full overflow-hidden rounded-lg bg-slate-100`}>
        {current.type === 'image'
          ? <img key={current.src} src={current.src} alt={product.title} loading="lazy" className="block h-full w-full object-contain" />
          : <video key={current.src} src={current.src} controls preload="metadata" className="block h-full w-full bg-black object-contain" />}

        {items.length > 1 && (<>
          <button type="button" aria-label="Previous" onClick={() => go(-1)} className={`${arrow} left-2`}>‹</button>
          <button type="button" aria-label="Next" onClick={() => go(1)} className={`${arrow} right-2`}>›</button>
          <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-semibold text-white">
            {at + 1} / {items.length}
          </span>
        </>)}
      </div>

      {items.length > 1 && (
        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
          {items.map((item, i) => (
            <button
              key={item.src}
              type="button"
              aria-label={`Show ${item.type} ${i + 1}`}
              onClick={() => setIndex(i)}
              className={`relative size-12 flex-none cursor-pointer overflow-hidden rounded-md border-2 border-solid bg-slate-100 p-0 ${i === at ? 'border-violet-600' : 'border-transparent'}`}
            >
              {item.type === 'image'
                ? <img src={item.src} alt="" className="block h-full w-full object-cover" />
                : <>
                    <video src={`${item.src}#t=0.1`} muted preload="metadata" className="pointer-events-none block h-full w-full object-cover" />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-xs text-white">▶</span>
                  </>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}