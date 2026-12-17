import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from './api';
import { categories } from './categories';

const inputs = [['title', 'Title'], ['price', 'Price per piece (USD)'], ['moq', 'Minimum order'],
  ['bulkQty', 'Bulk quantity'], ['bulkPrice', 'Bulk price (USD)'], ['stock', 'Stock']];

export default function ProductManager({ heading }) {

  const { pathname, key } = useLocation();
  const adding = pathname === '/add-product';
  const nav = useNavigate();
  const [list, setList] = useState([]);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const load = () => api('/my-products').then(setList).catch((e) => setError(e.message));
  useEffect(() => { load(); setEditing(null); setError(''); }, [key]);

  const save = async (e) => {
    e.preventDefault();
    try {
      await api(adding ? '/products' : `/products/${editing._id}`, adding ? 'POST' : 'PUT', new FormData(e.target));
      setError('');
      if (adding) return nav('/my-products');
      setEditing(null);
      load();
    } catch (err) { setError(err.message); }
  };

  const current = adding ? null : editing;

  return (<>
    <h2>{adding ? 'Add new product' : editing ? 'Edit product' : heading}</h2>
    {error && <p className="error">{error}</p>}
    {(adding || editing) && (
      <form className="panel wide" key={current?._id || 'new'} onSubmit={save}>
        {inputs.map(([name, label]) => (
          <label key={name}>{label}
            <input name={name} defaultValue={current?.[name]} required
              type={name === 'title' ? 'text' : 'number'}
              step={/price/i.test(name) ? '0.01' : '1'} min="0" />
          </label>
        ))}
        <label>Product image (JPG, PNG or WEBP, up to 2 MB)
          <input name="image" type="file" accept="image/jpeg,image/png,image/webp" />
        </label>
        {current?.image && <img className="thumb" src={current.image} alt="Current product" />}
        <label>Category
          <select name="category" defaultValue={current?.category}>
            {categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>Description<textarea name="description" defaultValue={current?.description} /></label>
        <button className="primary">{adding ? 'Add product' : 'Save changes'}</button>
        {!adding && <button type="button" onClick={() => setEditing(null)}>Cancel</button>}
      </form>
    )}
        {!adding && !editing && !list.length && <p>You have no products yet.</p>}
    {!adding && !editing && list.map((p) => (
      <div className="row" key={p._id}>
        {p.image && <img className="thumb" src={p.image} alt={p.title} />}
        <span>{p.title}, {p.stock} in stock</span>
        <button onClick={() => { setEditing(p); window.scrollTo(0, 0); }}>Edit</button>
        <button onClick={() => window.confirm(`Delete ${p.title}?`) && api(`/products/${p._id}`, 'DELETE').then(load)}>Delete</button>
      </div>
    ))}
  </>);
}