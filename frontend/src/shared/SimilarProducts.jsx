import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money } from './api';
import { mediaOf } from './Gallery';

const arrow = 'absolute top-[30%] z-10 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-0 bg-white p-0 text-2xl text-slate-700 shadow-[0_2px_10px_#0f172a40] hover:bg-slate-50';

export default function SimilarProducts({ id }) {
  const [list, setList] = useState([]);
  const row = useRef(null);
  useEffect(() => { api(`/products/${id}/similar`).then(setList).catch(() => setList([])); }, [id]);
  if (!list.length) return null; // nothing similar: show nothing

  const slide = (dir) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.8, behavior: 'smooth' });

  return (
    <section className="box-border rounded-xl border border-solid border-[#e3e0f5] bg-white p-5 shadow-[0_4px_14px_#6d28d914]">
      <h2 className="m-0 text-2xl font-bold">Similar products</h2>
      <p className="m-0 mb-4 mt-1 text-sm text-slate-500">The same kind of product, plus things that go with it.</p>
      <div className="relative">
        <button type="button" aria-label="Previous" onClick={() => slide(-1)} className={`${arrow} -left-3`}>‹</button>
        <div ref={row} className="flex gap-4 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none]">
          {list.map((s) => {
            const { images } = mediaOf(s);
            const low = Math.min(s.price, s.bulkPrice);
            const high = Math.max(s.price, s.bulkPrice);
            return (
              <Link key={s._id} to={`/product/${s._id}`} className="w-[190px] flex-none text-[#102a43] no-underline">
                <div className="group relative aspect-square w-full overflow-hidden rounded-lg bg-slate-100">
                  {images[0]
                    ? <img src={images[0]} alt={s.title} loading="lazy" className="block h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105" />
                    : <div className="flex h-full w-full items-center justify-center text-sm text-slate-400">No photo</div>}
                  {s.relation === 'together' && (
                    <span className="absolute left-2 top-2 rounded-full bg-violet-700 px-2 py-0.5 text-[11px] font-bold text-white">Goes with it</span>
                  )}
                </div>
                <div className="mt-2 line-clamp-2 text-sm">{s.title}</div>
                <div className="mt-1 font-bold">{low === high ? money(low) : `${money(low)}-${money(high)}`}</div>
                <div className="text-sm text-slate-600">MOQ: {s.moq} piece{s.moq === 1 ? '' : 's'}</div>
              </Link>
            );
          })}
        </div>
        <button type="button" aria-label="Next" onClick={() => slide(1)} className={`${arrow} -right-3`}>›</button>
      </div>
    </section>
  );
}