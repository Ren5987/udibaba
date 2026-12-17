import { useEffect, useState } from 'react';
import { api } from './api';
import { categories } from './categories';

const inputs = [['title', 'Title'], ['price', 'Price per piece (USD)'], ['moq', 'Minimum order'],
  ['bulkQty', 'Bulk quantity'], ['bulkPrice', 'Bulk price (USD)'], ['stock', 'Stock']];

export default function ProductManager({ heading }) {
  const [list, setList] = useState([]);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const load = () => api('/my-products').then(setList).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
      await api(editing ? `/products/${editing._id}` : '/products', editing ? 'PUT' : 'POST', new FormData(form));
      form.reset();
      setEditing(null);
      setError('');
      load();
    } catch (err) { setError(err.message); }
  };

  return (<>
    <h2>{heading}</h2>
    <form className="panel wide" key={editing?._id || 'new'} onSubmit={save}>
      <h3>{editing ? 'Edit product' : 'Add product'}</h3>
      {inputs.map(([name, label]) => (
        <label key={name}>{label}
          <input name={name} defaultValue={editing?.[name]} required
            type={name === 'title' ? 'text' : 'number'}
            step={/price/i.test(name) ? '0.01' : '1'} min="0" />
        </label>
      ))}
      <label>Product image (JPG, PNG or WEBP, up to 2 MB)
        <input name="image" type="file" accept="image/jpeg,image/png,image/webp" />
      </label>
      {editing?.image && <img className="thumb" src={editing.image} alt="Current product" />}
      <label>Category
        <select name="category" defaultValue={editing?.category}>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label>Description<textarea name="description" defaultValue={editing?.description} /></label>
      {error && <p className="error">{error}</p>}
      <button className="primary">{editing ? 'Save changes' : 'Add product'}</button>
    </form>
    {list.map((p) => (
      <div className="row" key={p._id}>
        {p.image && <img className="thumb" src={p.image} alt={p.title} />}
        <span>{p.title}, {p.stock} in stock</span>
        <button onClick={() => setEditing(p)}>Edit</button>
        <button onClick={() => window.confirm(`Delete ${p.title}?`) && api(`/products/${p._id}`, 'DELETE').then(load)}>Delete</button>
      </div>
    ))}
  </>);
}