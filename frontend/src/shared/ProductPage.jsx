import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, money } from './api';
import { toast, promptBox } from './ui';
import ProductGallery from './ProductGallery';
import Stars from './Stars';
import Reviews from './Reviews';
import SimilarProducts from './SimilarProducts';

const panel = 'box-border rounded-xl border border-solid border-[#e3e0f5] bg-white p-5 shadow-[0_4px_14px_#6d28d914]';

function Price({ value }) {
  const [whole, cents] = Number(value).toFixed(2).split('.');
  return (
    <span className="font-extrabold">
      <span className="mr-1 text-lg">Rs.</span>
      <span className="text-3xl">{Number(whole).toLocaleString('en-IN')}</span>
      <span className="text-base">.{cents}</span>
    </span>
  );
}

// Re-mounts when you click another product, so the gallery and reviews start fresh
export default function ProductPage(props) {
  const { id } = useParams();
  return <ProductView key={id} id={id} {...props} />;
}

function ProductView({ id, user, cart = [], add, favorites, toggle }) {
  const nav = useNavigate();
  const [p, setP] = useState(null);
  const [error, setError] = useState('');

  const load = () => api(`/products/${id}`).then(setP).catch((e) => setError(e.message));
  useEffect(() => { window.scrollTo(0, 0); load(); }, []);

  if (error) {
    return (
      <div className="mx-auto max-w-md py-10 text-center">
        <p className="m-0 mb-3 text-red-700">{error}</p>
        <Link to="/">Back to products</Link>
      </div>
    );
  }
  if (!p) return <p>Loading…</p>;

  const seller = p.retailer;
  const own = !!user && seller._id === user.id;
  const inCart = cart.some((i) => i._id === p._id);
  const saved = favorites?.some((i) => i._id === p._id);
  const soldOut = p.stock < p.moq;
  const chatUrl = (chatId) => (user.role === 'customer' ? `/messages?chat=${chatId}` : `/dashboard?tab=Messages&chat=${chatId}`);

  const tiers = p.bulkQty > p.moq
    ? [
        { label: p.bulkQty - 1 > p.moq ? `${p.moq}-${p.bulkQty - 1} pieces` : `${p.moq} piece${p.moq === 1 ? '' : 's'}`, price: p.price },
        { label: `≥${p.bulkQty} pieces`, price: p.bulkPrice },
      ]
    : [{ label: `≥${p.moq} pieces`, price: p.bulkPrice }];

  const link = window.location.origin + window.location.pathname;
  const withLink = (text) => `${text}\n\nProduct: ${link}`;

  const sendInquiry = async () => {
    if (!user) return toast('Please sign in to message the seller', 'info');
    const text = await promptBox({
      title: `Send inquiry to ${seller.name}`,
      message: `Ask about "${p.title}": price, quantity, customization or delivery.`,
      placeholder: 'Write your inquiry…',
      confirmText: 'Send inquiry',
      multiline: true,
    });
    if (!text) return;
    try {
      await api('/inquiries', 'POST', { type: 'message', productId: p._id, text: withLink(text) });
      toast('Inquiry sent. You will see the reply under Messages.');
    } catch (e) { toast(e.message, 'error'); }
  };

  const chatNow = async () => {
    if (!user) return toast('Please sign in to chat with the seller', 'info');
    try {
      const chats = await api('/inquiries?type=message');
      const found = chats.find((c) => c.seller?._id === seller._id && c.buyer?._id === user.id);
      // this product's link is already in the chat: just open it
      if (found && [found.text, ...found.replies.map((r) => r.text)].some((t) => t.includes(link))) {
        return nav(chatUrl(found._id));
      }
      const text = await promptBox({
        title: `Chat with ${seller.name}`,
        message: `Send a message about "${p.title}".`,
        placeholder: 'Type your message…',
        confirmText: found ? 'Send' : 'Start chat',
      });
      if (!text) return found && nav(chatUrl(found._id));
      if (found) {
        await api(`/inquiries/${found._id}/reply`, 'POST', { text: withLink(text) });
        return nav(chatUrl(found._id));
      }
      const created = await api('/inquiries', 'POST', { type: 'message', productId: p._id, text: withLink(text) });
      nav(chatUrl(created._id));
    } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <div className="relative left-1/2 flex w-[min(1280px,calc(100vw-32px))] -translate-x-1/2 flex-col gap-5">
      <div aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
        <Link to="/">Home</Link>›
        <Link to={`/?category=${encodeURIComponent(p.category)}`}>{p.category}</Link>›
        <span className="min-w-0 truncate">{p.title}</span>
      </div>

      <div className="[display:grid] grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,480px)_minmax(0,1fr)_300px]">
        <ProductGallery product={p} />

        {/* Info */}
        <div className={`${panel} flex min-w-0 flex-col gap-4`}>
          <h1 className="m-0 break-words text-2xl font-bold leading-snug">{p.title}</h1>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            {p.rating.count > 0 ? (<>
              <Stars value={p.rating.avg} />
              <strong>{p.rating.avg.toFixed(1)}</strong>
              <a href="#reviews" className="text-inherit">({p.rating.count} review{p.rating.count === 1 ? '' : 's'})</a>
            </>) : <span className="opacity-60">No reviews yet</span>}
            {p.sold > 0 && <><span className="opacity-30">|</span><span>{p.sold.toLocaleString()} sold</span></>}
          </div>

          <div className="flex flex-wrap gap-x-10 gap-y-3 rounded-lg bg-slate-50 p-4">
            {tiers.map((t) => (
              <div key={t.label}>
                <Price value={t.price} />
                <div className="text-sm text-slate-500">{t.label}</div>
              </div>
            ))}
          </div>

          <dl className="m-0 flex flex-col gap-1.5 text-sm">
            <div className="flex gap-3"><dt className="w-36 flex-none text-slate-500">Minimum order</dt><dd className="m-0">{p.moq} piece{p.moq === 1 ? '' : 's'}</dd></div>
            <div className="flex gap-3"><dt className="w-36 flex-none text-slate-500">Available stock</dt><dd className="m-0">{p.stock.toLocaleString()} pieces</dd></div>
            <div className="flex gap-3"><dt className="w-36 flex-none text-slate-500">Category</dt><dd className="m-0">{p.category}</dd></div>
          </dl>

          <div className="flex items-center gap-3 rounded-lg border border-solid border-slate-200 p-3">
            <div className="flex size-11 flex-none items-center justify-center rounded-full bg-violet-100 text-lg font-extrabold text-violet-700">
              {seller.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="break-words font-bold">{seller.name}</div>
              <div className="text-sm capitalize text-slate-500">{seller.role}</div>
            </div>
          </div>

          {!own && add && (
            <div className="flex gap-2">
              <button
                type="button"
                disabled={soldOut || inCart}
                onClick={() => { add(p); toast(`${p.title} added to your cart`); }}
                className="h-11 flex-1 cursor-pointer rounded-md border-0 bg-violet-700 text-sm font-bold text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {soldOut ? 'Out of stock' : inCart ? 'In cart' : 'Add to cart'}
              </button>
              {toggle && (
                <button
                  type="button"
                  aria-label="Favorite"
                  onClick={() => toggle(p)}
                  className="h-11 w-11 cursor-pointer rounded-md border border-solid border-slate-300 bg-white p-0 text-xl hover:bg-slate-50"
                >
                  {saved ? '♥' : '♡'}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-4">
          <div className={panel}>
            <h3 className="m-0 mb-2 text-lg font-bold">Shipping</h3>
            <p className="m-0 text-sm text-slate-600">
              You enter your delivery address at checkout. Ask the seller about shipping cost and delivery time before you order.
            </p>
          </div>
          <div className={panel}>
            <h3 className="m-0 mb-2 text-lg font-bold">Order protection</h3>
            <p className="m-0 text-sm text-slate-600">Secure card payments, processed by Stripe. Your card details never reach the seller.</p>
          </div>
          {own ? (
            <p className="m-0 rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600">This is your own product.</p>
          ) : (<>
            <button
              type="button"
              onClick={sendInquiry}
              className="h-12 w-full cursor-pointer rounded-full border-0 bg-[#e85d04] text-base font-bold text-white hover:bg-[#cf5203]"
            >
              Send inquiry
            </button>
            <button
              type="button"
              onClick={chatNow}
              className="h-12 w-full cursor-pointer rounded-full border border-solid border-[#102a43] bg-white text-base font-bold text-[#102a43] hover:bg-slate-50"
            >
              Chat now
            </button>
          </>)}
        </div>
      </div>

      {p.description && (
        <section className={panel}>
          <h2 className="m-0 mb-3 text-2xl font-bold">Product description</h2>
          <p className="m-0 whitespace-pre-line break-words">{p.description}</p>
        </section>
      )}

      <SimilarProducts id={p._id} />
      <div id="reviews"><Reviews productId={p._id} onChange={load} /></div>
      
    </div>
  );
}