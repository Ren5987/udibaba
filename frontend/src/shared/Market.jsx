import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, money } from './api';

export default function Market({ user }) {
  const [products, setProducts] = useState([]);
  const [q, setQ] = useState('');
  const [params] = useSearchParams();
  const category = params.get('category') || '';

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
    {!products.length && <p>No products found.</p>}
    <div className="grid">
      {products.map((p) => (
        <article key={p._id}>
          {p.image && <img src={p.image} alt={p.title} />}
          <h3>{p.title}</h3>
          <p className="muted">{p.retailer?.name} ({p.retailer?.role})</p>
          <p>{p.description}</p>
          <p>{money(p.price)} from {p.moq} pieces<br />{money(p.bulkPrice)} from {p.bulkQty} pieces</p>
          {p.retailer?.name === user.name && p.retailer?._id === user.id
            ? <strong>Your product</strong>
            : <button className="primary" onClick={() => inquire(p)}>Send message</button>}
        </article>
      ))}
    </div>
  </>);
}