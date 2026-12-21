import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, money } from './api';
import Description from './Description';
import CardImage from './CardImage';
import { toast, promptBox } from './ui';

const SUPPLIER = { retailer: 'wholesalers', wholesaler: 'manufacturers' };

export default function Market({ user, cart, add }) {
  const nav = useNavigate();
  const [products, setProducts] = useState(null);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [params] = useSearchParams();
  const category = params.get('category') || '';
  const supplier = SUPPLIER[user.role];

  useEffect(() => {
    const timer = setTimeout(() => api(`/products?${new URLSearchParams({ q, category })}`)
      .then((d) => { setProducts(d); setError(''); })
      .catch((e) => setError(e.message)), 250);
    return () => clearTimeout(timer);
  }, [q, category]);

  const inquire = async (p) => {
    const text = await promptBox({
      title: `Message ${p.retailer?.name || 'the seller'}`,
      message: `Ask about "${p.title}": price, stock, delivery or anything else.`,
      placeholder: 'Write your message…',
      confirmText: 'Send message',
      multiline: true,
    });
    if (!text) return;
    try {
      await api('/inquiries', 'POST', { type: 'message', productId: p._id, text });
      toast('Message sent. You will see the reply under Messages.');
    } catch (e) { toast(e.message, 'error'); }
  };

  const open = (e, p) => {
    if (e.target.closest('a, button, input, textarea, select, video')) return;
    nav(`/product/${p._id}`);
  };

  return (<>
    <section className="hero">
      <h1>Buy from {supplier}. Pay less per piece.</h1>
      <input aria-label="Search products" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
    </section>
    <h2>{category || `Products from ${supplier}`}</h2>
    {error && <p className="error">{error}</p>}
    {products?.length === 0 && <p>No products from {supplier} yet.</p>}
    <div className="grid">
      {products?.map((p) => {
        const inCart = cart.some((i) => i._id === p._id);
        return (
          <article key={p._id} className="cursor-pointer self-start" onClick={(e) => open(e, p)}>
            <CardImage product={p} />
            <h3 className="m-0 my-2 line-clamp-2 min-h-[3rem] break-words text-lg leading-6">
              <Link to={`/product/${p._id}`} title={p.title} className="text-inherit no-underline hover:underline">{p.title}</Link>
            </h3>
            <p className="muted">Sold by {p.retailer?.name} ({p.retailer?.role})</p>
            <Description text={p.description} />
            <dl className="ladder">
              <div><dt>{p.moq}+ pieces</dt><dd>{money(p.price)}</dd></div>
              <div><dt>{p.bulkQty}+ pieces</dt><dd>{money(p.bulkPrice)}</dd></div>
            </dl>
            <button
              className="primary"
              disabled={p.stock < p.moq || inCart}
              onClick={() => { add(p); toast(`${p.title} added to your cart`); }}
            >
              {p.stock < p.moq ? 'Out of stock' : inCart ? 'In cart' : 'Add to cart'}
            </button>{' '}
            <button onClick={() => inquire(p)}>Send message</button>
          </article>
        );
      })}
    </div>
  </>);
}