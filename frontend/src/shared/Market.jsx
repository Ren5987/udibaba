import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, money } from './api';
import Description from './Description';

export default function Market({ user, cart, add }) {
  const [products, setProducts] = useState([]);
  const [q, setQ] = useState('');
  const [params] = useSearchParams();
  const category = params.get('category') || '';
  const canBuy = user.role !== 'manufacturer';

  useEffect(() => {
    const timer = setTimeout(() => api(`/products?${new URLSearchParams({ q, category })}`)
      .then(setProducts).catch(() => setProducts([])), 250);
    return () => clearTimeout(timer);
  }, [q, category]);

  const inquire = async (p) => {
    const text = prompt(`Your message about ${p.title}`);
    if (!text) return;
    try {
      await api('/inquiries', 'POST', { type: 'message', productId: p._id, text });
      alert('Message sent');
    } catch (e) { alert(e.message); }
  };

  return (<>
    <h2>Marketplace: {category || 'All categories'}</h2>
    <input placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
    {!products.length && <p>No products from your suppliers yet.</p>}
    <div className="grid">
      {products.map((p) => {
        const inCart = cart.some((i) => i._id === p._id);
        return (
          <article key={p._id}>
            {p.image && <img src={p.image} alt={p.title} />}
            <h3>{p.title}</h3>
            <p className="muted">{p.retailer?.name} ({p.retailer?.role})</p>
            <Description text={p.description} />
            <p>{money(p.price)} from {p.moq} pieces<br />{money(p.bulkPrice)} from {p.bulkQty} pieces</p>
            {canBuy && <>
              <button className="primary" disabled={p.stock < p.moq || inCart} onClick={() => add(p)}>
                {p.stock < p.moq ? 'Out of stock' : inCart ? 'In cart' : 'Add to cart'}
              </button>{' '}
              <button onClick={() => inquire(p)}>Send message</button>
            </>}
          </article>
        );
      })}
    </div>
  </>);
}