import { useEffect, useState } from 'react';
import { api } from './api';
import Stars from './Stars';
import { toast } from './ui';

const mask = (name = '') => (name ? `${name.slice(0, 1)}***` : 'Anonymous');
const TABS = [['product', 'Product reviews'], ['store', 'Store reviews']];

function Breakdown({ group }) {
  return (
    <div className="flex flex-wrap items-center gap-8">
      <div className="text-center">
        <div className="text-5xl font-extrabold leading-none">{group.count ? group.avg.toFixed(1) : '–'}</div>
        <div className="mt-2"><Stars value={group.avg} size="text-xl" /></div>
        <div className="mt-1 text-sm opacity-60">{group.count} review{group.count === 1 ? '' : 's'}</div>
      </div>
      <div className="flex min-w-[220px] max-w-md flex-1 flex-col gap-1.5">
        {[5, 4, 3, 2, 1].map((n, i) => {
          const c = group.breakdown[i];
          const pct = group.count ? (c / group.count) * 100 : 0;
          return (
            <div key={n} className="flex items-center gap-2 text-sm">
              <span className="w-8">{n} ★</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                <i className="block h-full rounded-full bg-orange-500" style={{ width: `${pct}%` }} />
              </div>
              <span className="w-8 text-right opacity-60">{c}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ReviewForm({ kind, mine, productId, onSaved }) {
  const [rating, setRating] = useState(mine?.rating || 0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState(mine?.text || '');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return toast('Choose a star rating first', 'error');
    setBusy(true);
    try {
      await api(`/products/${productId}/reviews`, 'POST', { kind, rating, text });
      toast(mine ? 'Review updated' : 'Thank you for your review');
      onSaved();
    } catch (err) { toast(err.message, 'error'); }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="mt-5 box-border flex flex-col gap-3 rounded-xl bg-slate-50 p-4">
      <strong>{mine ? 'Update your review' : kind === 'store' ? 'Review this store' : 'Review this product'}</strong>
      <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`${n} star${n > 1 ? 's' : ''}`}
            onMouseEnter={() => setHover(n)}
            onClick={() => setRating(n)}
            className={`cursor-pointer border-0 bg-transparent p-0 text-3xl leading-none ${n <= (hover || rating) ? 'text-orange-500' : 'text-slate-300'}`}
          >
            ★
          </button>
        ))}
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={1000}
        placeholder="Share your experience (optional)"
        className="box-border min-h-24 w-full rounded-md border border-solid border-slate-300 bg-white px-3 py-2.5 text-sm"
      />
      <button
        disabled={busy}
        className="w-fit cursor-pointer rounded-md border-0 bg-violet-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? 'Saving…' : mine ? 'Update review' : 'Submit review'}
      </button>
    </form>
  );
}

export default function Reviews({ productId, onChange }) {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('product');
  const [error, setError] = useState('');

  const load = () => api(`/products/${productId}/reviews`)
    .then((d) => { setData(d); setError(''); })
    .catch((e) => setError(e.message));
  useEffect(() => { load(); }, [productId]);

  const saved = () => { load(); onChange?.(); };
  const group = data?.[tab];
  const mine = group?.list.find((r) => r.mine);

  return (
    <section className="box-border rounded-xl border border-solid border-[#e3e0f5] bg-white p-5 shadow-[0_4px_14px_#6d28d914]">
      <h2 className="m-0 mb-4 text-2xl font-bold">Ratings &amp; Reviews</h2>
      {error && <p className="m-0 mb-3 rounded-lg bg-red-50 px-3 py-2 text-red-700">{error}</p>}
      {!data ? <p className="m-0 opacity-60">Loading reviews…</p> : (<>
        <div className="flex gap-6 border-0 border-b border-solid border-slate-200">
          {TABS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`-mb-px cursor-pointer border-0 border-b-2 border-solid bg-transparent px-1 pb-3 text-base font-bold ${tab === key ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-500'}`}
            >
              {label} ({data[key].count})
            </button>
          ))}
        </div>

        <div className="py-5"><Breakdown group={group} /></div>

        {data.canReview[tab]
          ? <ReviewForm key={`${tab}-${mine?._id || 'new'}`} kind={tab} mine={mine} productId={productId} onSaved={saved} />
          : <p className="m-0 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
              Only buyers with a paid order {tab === 'store' ? 'from this seller' : 'for this product'} can write a review.
            </p>}

        <div className="mt-4 flex flex-col">
          {!group.list.length && <p className="m-0 py-4 opacity-60">No {tab} reviews yet.</p>}
          {group.list.map((r) => (
            <div key={r._id} className="border-0 border-t border-solid border-slate-200 py-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <strong>{r.mine ? 'You' : mask(r.authorName)}</strong>
                <Stars value={r.rating} />
                <span className="text-sm opacity-60">{new Date(r.createdAt).toLocaleDateString()}</span>
              </div>
              {r.text && <p className="m-0 mt-2 whitespace-pre-line break-words">{r.text}</p>}
            </div>
          ))}
        </div>
      </>)}
    </section>
  );
}