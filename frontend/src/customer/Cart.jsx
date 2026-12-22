import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money } from '../shared/api';
import { mediaOf } from '../shared/Gallery';
import { toast } from '../shared/ui';

const panel = 'box-border rounded-xl border border-solid border-[#e3e0f5] bg-white shadow-[0_4px_14px_#6d28d914]';
const stepBtn = 'flex size-9 flex-none cursor-pointer items-center justify-center rounded-md border border-solid border-slate-300 bg-white p-0 text-lg leading-none text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40';

export default function Cart({ user, cart, setCart }) {
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [capped, setCapped] = useState(null); // id of the item whose quantity hit the stock limit

  const price = (i) => (i.qty >= i.bulkQty ? i.bulkPrice : i.price);
  const clamp = (i, n) => Math.min(Math.max(n, i.moq), i.stock);
  const setQty = (id, qty) => setCart(cart.map((x) => (x._id === id ? { ...x, qty } : x)));

  // Typing: never let the number go above the stock, and say why
  const typeQty = (i, raw) => {
    if (raw === '') return setQty(i._id, 0); // empty while the user is typing a new number
    let n = Math.floor(Number(raw));
    if (!Number.isFinite(n) || n < 0) return;
    if (n > i.stock) {
      n = i.stock;
      setCapped(i._id);
    } else {
      setCapped(null);
    }
    setQty(i._id, n);
  };

  const pieces = cart.reduce((s, i) => s + (i.qty || 0), 0);
  const total = cart.reduce((s, i) => s + i.qty * price(i), 0);
  const saved = cart.reduce((s, i) => s + (i.qty >= i.bulkQty ? i.qty * (i.price - i.bulkPrice) : 0), 0);

  const pay = async (e) => {
    e.preventDefault();
    const bad = cart.find((i) => !Number.isInteger(i.qty) || i.qty < i.moq || i.qty > i.stock);
    if (bad) {
      setError(`${bad.title}: order between ${bad.moq} and ${bad.stock} pieces`);
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { url } = await api('/checkout', 'POST', { address, items: cart.map((i) => ({ id: i._id, qty: i.qty })) });
      window.location.href = url;
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  if (!cart.length) {
    return (
      <div className={`${panel} mx-auto flex max-w-md flex-col items-center gap-3 p-10 text-center`}>
        <span className="text-5xl">🛒</span>
        <h2 className="m-0 text-xl font-bold">Your cart is empty</h2>
        <p className="m-0 text-sm text-slate-500">Add some products and they will show up here.</p>
        <Link to="/" className="mt-2 rounded-md bg-violet-700 px-5 py-2.5 text-sm font-bold text-white no-underline hover:bg-violet-800">
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={pay}
      className="relative left-1/2 flex w-[min(1100px,calc(100vw-32px))] -translate-x-1/2 flex-col gap-5"
    >
      <h2 className="m-0 text-[2rem] font-bold text-violet-700">
        Your cart <span className="text-base font-semibold text-slate-500">({cart.length} item{cart.length === 1 ? '' : 's'})</span>
      </h2>

      <div className="[display:grid] grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Items */}
        <div className="flex flex-col gap-3">
          {cart.map((i) => {
            const { images } = mediaOf(i);
            const unit = price(i);
            const bulkOn = i.qty >= i.bulkQty;
            const canSave = !bulkOn && i.bulkPrice < i.price;
            return (
              <div key={i._id} className={`${panel} flex flex-wrap gap-4 p-4 sm:flex-nowrap`}>
                <Link to={`/product/${i._id}`} className="flex-none">
                  {images[0]
                    ? <img src={images[0]} alt={i.title} className="block size-24 rounded-lg bg-slate-100 object-cover sm:size-28" />
                    : <div className="flex size-24 items-center justify-center rounded-lg bg-slate-100 text-3xl sm:size-28">📦</div>}
                </Link>

                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link to={`/product/${i._id}`} className="break-words text-base font-bold text-[#102a43] no-underline hover:underline">
                        {i.title}
                      </Link>
                      <div className="text-sm text-slate-500">
                        {i.retailer?.name && <>Sold by {i.retailer.name} · </>}{i.category}
                      </div>
                    </div>
                    <div className="flex-none text-right">
                      <div className="text-lg font-extrabold">{money(i.qty * unit)}</div>
                      <div className="text-xs text-slate-500">{money(unit)} each</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span>Minimum order: {i.moq}</span>
                    <span>In stock: {i.stock.toLocaleString()}</span>
                    {bulkOn && <span className="rounded-full bg-green-100 px-2 py-0.5 font-semibold text-green-700">Bulk price applied</span>}
                    {canSave && <span className="text-violet-700">Buy {i.bulkQty}+ to pay {money(i.bulkPrice)} each</span>}
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={i.qty <= i.moq}
                        onClick={() => { setCapped(null); setQty(i._id, clamp(i, (i.qty || i.moq) - 1)); }}
                        className={stepBtn}
                      >
                        −
                      </button>
                      <input
                        type="number"
                        aria-label="Quantity"
                        min={i.moq}
                        max={i.stock}
                        required
                        value={i.qty || ''}
                        onChange={(e) => typeQty(i, e.target.value)}
                        onBlur={() => { setCapped(null); setQty(i._id, clamp(i, i.qty || i.moq)); }}
                        className="box-border h-9 w-24 rounded-md border border-solid border-slate-300 bg-white px-2 text-center text-sm font-semibold text-[#102a43]"
                      />
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={i.qty >= i.stock}
                        onClick={() => { setCapped(null); setQty(i._id, clamp(i, (i.qty || 0) + 1)); }}
                        className={stepBtn}
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => { setCart(cart.filter((x) => x._id !== i._id)); toast(`${i.title} removed from your cart`, 'info'); }}
                      className="cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>

                  {capped === i._id && (
                    <p className="m-0 text-xs font-semibold text-red-600">
                      Only {i.stock.toLocaleString()} piece{i.stock === 1 ? '' : 's'} in stock. Quantity set to the maximum.
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary */}
        <aside className={`${panel} flex flex-col gap-3.5 p-5 lg:sticky lg:top-4`}>
          <h3 className="m-0 text-lg font-bold">Order summary</h3>

          <div className="flex justify-between text-sm"><span className="text-slate-500">Items</span><span>{cart.length}</span></div>
          <div className="flex justify-between text-sm"><span className="text-slate-500">Total pieces</span><span>{pieces.toLocaleString()}</span></div>
          {saved > 0 && (
            <div className="flex justify-between text-sm font-semibold text-green-700"><span>Bulk savings</span><span>− {money(saved)}</span></div>
          )}
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 border-0 border-t border-solid border-slate-200 pt-3">
            <span className="font-bold">Total</span>
            <span className="break-all text-right text-2xl font-extrabold">{money(total)}</span>
          </div>
          <p className="m-0 text-xs text-slate-500">Shipping cost is agreed with the seller. Ask them before you pay.</p>

          {user ? (<>
            <label className="flex flex-col gap-1 text-sm font-semibold">Delivery address and phone
              <textarea
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Full address, city and a phone number"
                className="box-border min-h-24 w-full rounded-md border border-solid border-slate-300 bg-white px-3 py-2.5 text-sm font-normal text-[#102a43]"
              />
            </label>
            {error && <p className="m-0 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <button
              disabled={busy}
              className="h-12 w-full cursor-pointer rounded-md border-0 bg-violet-700 text-base font-bold text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? 'Opening payment…' : 'Pay with Stripe'}
            </button>
            <p className="m-0 text-center text-xs text-slate-500">🔒 Secure card payment. Your card details never reach the seller.</p>
          </>) : (
            <Link to="/login" className="flex h-12 items-center justify-center rounded-md bg-violet-700 text-base font-bold text-white no-underline hover:bg-violet-800">
              Log in to pay
            </Link>
          )}
        </aside>
      </div>
    </form>
  );
}