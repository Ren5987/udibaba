import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api, money } from './api';
import { useCategories, addCategory } from './categories';
import { mediaOf } from './Gallery';
import { toast, confirmBox, promptBox } from './ui';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const MAX_IMAGES = 8;
const MAX_VIDEOS = 2;
const MB = 1024 * 1024;

const heading = 'm-0 mb-4 text-[2rem] font-bold text-violet-700';
const labelCls = 'flex min-w-0 flex-col gap-1.5 text-sm font-semibold text-[#1e1b4b]';
const field = 'box-border w-full rounded-lg border border-solid border-slate-300 bg-white px-3 py-2.5 text-sm font-normal text-[#102a43] outline-none transition focus:border-violet-600 focus:shadow-[0_0_0_3px_#7c3aed26]';
const primaryBtn = 'w-full cursor-pointer rounded-lg border-0 bg-gradient-to-r from-violet-700 to-violet-500 px-4 py-3 text-sm font-bold text-white shadow-[0_6px_16px_#6d28d933] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60';
const ghostBtn = 'cursor-pointer rounded-lg border border-solid border-slate-300 bg-white px-3.5 py-2 text-sm text-[#102a43] transition hover:border-violet-400 hover:bg-violet-50';
const section = 'm-0 mt-2 border-0 border-b border-solid border-violet-100 pb-2 text-xs font-bold uppercase tracking-wider text-violet-700';

let uid = 0;
const releaseAll = (list) => list.forEach((m) => m.file && URL.revokeObjectURL(m.src));
const fromProduct = (p) => {
  const { images, videos } = mediaOf(p);
  return [
    ...images.map((src) => ({ id: `m${uid++}`, kind: 'image', src, existing: true })),
    ...videos.map((src) => ({ id: `m${uid++}`, kind: 'video', src, existing: true })),
  ];
};

// One picker per kind: <MediaPicker kind="image" /> for photos, <MediaPicker kind="video" /> for videos
function MediaPicker({ kind, media, setMedia }) {
  const photo = kind === 'image';
  const accept = photo ? IMAGE_TYPES : VIDEO_TYPES;
  const max = photo ? MAX_IMAGES : MAX_VIDEOS;
  const maxMb = photo ? 5 : 50;
  const noun = photo ? 'photo' : 'video';
  const input = useRef(null);
  const [over, setOver] = useState(false);
  const mine = media.filter((m) => m.kind === kind);

  const addFiles = (fileList) => {
    let count = mine.length;
    const added = [];
    for (const file of fileList) {
      if (!accept.includes(file.type)) {
        toast(`${file.name}: use ${photo ? 'JPG, PNG or WEBP photos' : 'MP4, WEBM or MOV videos'} here`, 'error');
        continue;
      }
      if (file.size > maxMb * MB) { toast(`${file.name} is over ${maxMb} MB`, 'error'); continue; }
      if (count >= max) { toast(`You can add up to ${max} ${noun}s`, 'error'); continue; }
      count++;
      added.push({ id: `m${uid++}`, kind, src: URL.createObjectURL(file), file });
    }
    if (added.length) setMedia((list) => [...list, ...added]);
  };

  const remove = (m) => {
    if (m.file) URL.revokeObjectURL(m.src);
    setMedia((list) => list.filter((x) => x.id !== m.id));
  };

  return (
    <div className="flex flex-col gap-2">
      <div
        role="button"
        tabIndex={0}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), input.current?.click())}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); addFiles(Array.from(e.dataTransfer.files)); }}
        className={`box-border flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${over ? 'border-violet-600 bg-violet-50' : 'border-slate-300 bg-slate-50 hover:border-violet-400'}`}
      >
        <span className="text-3xl">{photo ? '📷' : '🎬'}</span>
        <strong className="text-sm">{photo ? 'Add photos' : 'Add videos'}: drag and drop, or click to choose</strong>
        <span className="text-xs text-slate-500">
          {photo ? 'JPG, PNG or WEBP' : 'MP4, WEBM or MOV'}, up to {max} {noun}s ({maxMb} MB each)
        </span>
        <span className="text-xs font-semibold text-violet-700">{mine.length}/{max} {noun}s</span>
      </div>
      <input
        ref={input}
        type="file"
        multiple
        accept={accept.join(',')}
        className="hidden"
        onChange={(e) => { addFiles(Array.from(e.target.files)); e.target.value = ''; }}
      />

      {mine.length > 0 && (
        <div className="[display:grid] grid-cols-3 gap-2">
          {mine.map((m, i) => (
            <div key={m.id} className="relative aspect-square overflow-hidden rounded-lg border border-solid border-slate-200 bg-slate-100">
              {photo
                ? <img src={m.src} alt="" className="block h-full w-full object-cover" />
                : <video src={m.src} muted preload="metadata" className="pointer-events-none block h-full w-full object-cover" />}
              {!photo && (
                <span className="absolute bottom-1 left-1 rounded bg-black/65 px-1.5 py-0.5 text-[10px] font-bold text-white">▶ Video</span>
              )}
              {photo && i === 0 && (
                <span className="absolute left-1 top-1 rounded bg-violet-700 px-1.5 py-0.5 text-[10px] font-bold text-white">Cover</span>
              )}
              <button
                type="button"
                aria-label="Remove"
                onClick={() => remove(m)}
                className="absolute right-1 top-1 flex size-6 cursor-pointer items-center justify-center rounded-full border-0 bg-black/65 p-0 text-sm leading-none text-white hover:bg-red-600"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProductManager({ heading: title }) {
  const cats = useCategories();
  const [list, setList] = useState([]);
  const [editing, setEditing] = useState(null);
  const [media, setMedia] = useState([]);
  const [category, setCategory] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { hash } = useLocation();
  const latest = useRef(media);
  latest.current = media;

  const load = () => api('/my-products').then(setList).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);
  useEffect(() => () => releaseAll(latest.current), []);

  // Switch the form between "add" (null) and "edit this product"
  const reset = (product = null) => {
    releaseAll(latest.current);
    setEditing(product);
    setMedia(product ? fromProduct(product) : []);
    setCategory(product?.category || '');
    setError('');
  };

  useEffect(() => {
    if (hash === '#add-product') {
      reset(null);
      document.getElementById('add-product')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [hash]);

  const edit = (p) => {
    reset(p);
    setTimeout(() => document.getElementById('add-product')?.scrollIntoView({ behavior: 'smooth' }), 0);
  };

  const newCategory = async () => {
    const name = await promptBox({
      title: 'Add a category',
      message: 'Buyers will be able to browse and filter products by it.',
      placeholder: 'For example: Sports and Outdoors',
      confirmText: 'Add category',
    });
    if (!name) return;
    try {
      const added = await addCategory(name);
      setCategory(added);
      toast(`Category "${added}" added`);
    } catch (e) { toast(e.message, 'error'); }
  };

  const save = async (e) => {
    e.preventDefault();
    const form = e.target;
    const data = new FormData(form);
    data.set('category', category || cats[0]);
    media.filter((m) => m.file && m.kind === 'image').forEach((m) => data.append('images', m.file));
    media.filter((m) => m.file && m.kind === 'video').forEach((m) => data.append('videos', m.file));
    if (editing) {
      data.append('keepImages', JSON.stringify(media.filter((m) => m.existing && m.kind === 'image').map((m) => m.src)));
      data.append('keepVideos', JSON.stringify(media.filter((m) => m.existing && m.kind === 'video').map((m) => m.src)));
    }
    setSaving(true);
    setError('');
    try {
      await api(editing ? `/products/${editing._id}` : '/products', editing ? 'PUT' : 'POST', data);
      toast(editing ? 'Product updated' : 'Product added to your store');
      form.reset();
      reset(null);
      load();
    } catch (err) { setError(err.message); }
    setSaving(false);
  };

  const remove = async (p) => {
    const ok = await confirmBox({
      title: 'Delete this product?',
      message: `"${p.title}" and all of its photos and videos will be removed permanently.`,
      confirmText: 'Delete product',
      danger: true,
    });
    if (!ok) return;
    try {
      await api(`/products/${p._id}`, 'DELETE');
      if (editing?._id === p._id) reset(null);
      toast('Product deleted');
      load();
    } catch (e) { toast(e.message, 'error'); }
  };

  const options = category && !cats.includes(category) ? [...cats, category] : cats;
  const numberField = (name, label, step = '1') => (
    <label key={name} className={labelCls}>{label}
      <input name={name} type="number" min="0" step={step} defaultValue={editing?.[name]} required className={field} />
    </label>
  );

   return (<>
    <h2 className={heading}>{title}</h2>
    <div className="[display:grid] grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <form
        id="add-product"
        key={editing?._id || 'new'}
        onSubmit={save}
        className="box-border flex min-w-0 flex-col gap-4 rounded-2xl border border-solid border-[#e3e0f5] bg-white p-6 shadow-[0_4px_14px_#6d28d914]"
      >
        <h3 className="m-0 text-xl font-bold text-[#1e1b4b]">{editing ? 'Edit product' : 'Add product'}</h3>

        <h4 className={section}>Basic information</h4>
        <label className={labelCls}>Title
          <input name="title" defaultValue={editing?.title} required maxLength={120} className={field} />
        </label>
        <div className={labelCls}>
          <span>Category</span>
          <div className="flex gap-2">
            <select value={category || cats[0]} onChange={(e) => setCategory(e.target.value)} className={`${field} min-w-0 flex-1`}>
              {options.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <button type="button" onClick={newCategory} className="flex-none cursor-pointer whitespace-nowrap rounded-lg border border-solid border-violet-200 bg-violet-50 px-4 text-sm font-semibold text-violet-700 hover:bg-violet-100">+ New</button>
          </div>
        </div>
        <label className={labelCls}>Description
          <textarea name="description" defaultValue={editing?.description} className={`${field} min-h-28 resize-y`} />
        </label>

        <h4 className={section}>Photos and videos</h4>
        <div className="[display:grid] grid-cols-1 items-start gap-3 sm:grid-cols-2">
          <MediaPicker kind="image" media={media} setMedia={setMedia} />
          <MediaPicker kind="video" media={media} setMedia={setMedia} />
        </div>

        <h4 className={section}>Pricing and stock</h4>
        <div className="[display:grid] grid-cols-1 gap-3 sm:grid-cols-2">
          {numberField('price', 'Price per piece (USD)', '0.01')}
          {numberField('moq', 'Minimum order')}
          {numberField('bulkQty', 'Bulk quantity')}
          {numberField('bulkPrice', 'Bulk price (USD)', '0.01')}
        </div>
        {numberField('stock', 'Stock')}

        {error && <p className="m-0 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button disabled={saving} className={primaryBtn}>
          {saving ? 'Saving, please wait…' : editing ? 'Save changes' : 'Add product'}
        </button>
        {editing && <button type="button" className={`${ghostBtn} w-full`} onClick={() => reset(null)}>Cancel</button>}
      </form>

      <div className="box-border min-w-0 rounded-2xl border border-solid border-[#e3e0f5] bg-white p-5 shadow-[0_4px_14px_#6d28d914] lg:sticky lg:top-4 lg:max-h-[calc(100vh-32px)] lg:overflow-y-auto">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="m-0 text-xl font-bold text-[#1e1b4b]">Your products</h3>
          <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-700">{list.length}</span>
        </div>
        {!list.length && <p className="m-0 rounded-xl border border-dashed border-violet-200 bg-violet-50 px-3 py-8 text-center text-sm text-slate-500">No products yet. Add your first one using the form.</p>}
        <div className="flex flex-col gap-3">
          {list.map((p) => {
            const { images, videos } = mediaOf(p);
            return (
              <div
                key={p._id}
                className={`box-border flex flex-wrap items-center gap-3 rounded-xl border border-solid p-3 transition hover:border-violet-400 hover:shadow-[0_6px_16px_#6d28d91f] ${editing?._id === p._id ? 'border-violet-700 bg-violet-50' : 'border-[#e3e0f5] bg-[#faf9ff]'}`}
              >
                {images[0]
                  ? <img className="size-16 flex-none rounded-lg object-cover" src={images[0]} alt={p.title} />
                  : <div className="flex size-16 flex-none items-center justify-center rounded-lg bg-slate-100 text-2xl">📦</div>}
                <div className="min-w-[140px] flex-1">
                  <div className="break-words text-base font-bold text-[#102a43]">{p.title}</div>
                  <div className="text-sm font-bold text-violet-700">{money(p.price)}</div>
                  <div className="text-xs text-slate-500">{p.category} · {p.stock} in stock</div>
                  <div className="text-xs text-slate-500">🖼 {images.length} · 🎬 {videos.length}</div>
                </div>
                <div className="flex gap-2">
                  <button type="button" className={ghostBtn} onClick={() => edit(p)}>Edit</button>
                  <button type="button" className="cursor-pointer rounded-lg border border-solid border-red-200 bg-red-50 px-3.5 py-2 text-sm font-semibold text-red-600 hover:bg-red-600 hover:text-white" onClick={() => remove(p)}>Delete</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  </>);
}