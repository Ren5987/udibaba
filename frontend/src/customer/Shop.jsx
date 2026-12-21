import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../shared/api';
import ProductCard from './ProductCard';

export default function Shop(props) {
  const [products, setProducts] = useState(null);
  const [q, setQ] = useState('');
  const [params] = useSearchParams();
  const category = params.get('category') || '';
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => api(`/products?${new URLSearchParams({ q, category })}`)
      .then((d) => { setProducts(d); setError(''); })
      .catch((e) => setError(e.message)), 250);
    return () => clearTimeout(timer);
  }, [q, category]);

  return (<>
    <section className="hero">
      <h1>Buy more, pay less per piece.</h1>
      <input aria-label="Search products" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
    </section>
    <h2>{category || 'All products'}</h2>
    {error && <p className="error">{error}</p>}
    {products?.length === 0 && <p>No products found.</p>}
    <div className="product-grid">
      {products?.map((p) => <ProductCard key={p._id} p={p} {...props} />)}
    </div>
  </>);
}