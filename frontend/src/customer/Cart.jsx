import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money } from '../shared/api';

export default function Cart({ user, cart, setCart }) {
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const price = (i) => i.qty >= i.bulkQty ? i.bulkPrice : i.price;

  const pay = async (e) => {
    e.preventDefault();
    try {
      const { url } = await api('/checkout', 'POST', { address, items: cart.map((i) => ({ id: i._id, qty: i.qty })) });
      window.location.href = url;
    } catch (err) { setError(err.message); }
  };

  if (!cart.length) return <p>Your cart is empty. <Link to="/">Browse products</Link></p>;

  return (
    <form className="panel wide" onSubmit={pay}>
      <h2>Your cart</h2>
      {cart.map((i) => (
        <div className="row" key={i._id}>
          <span>{i.title} at {money(price(i))}</span>
          <input type="number" aria-label="Quantity" min={i.moq} max={i.stock} required value={i.qty || ''}
            onChange={(e) => setCart(cart.map((x) => x._id === i._id ? { ...x, qty: Number(e.target.value) } : x))} />
          <button type="button" className="link" onClick={() => setCart(cart.filter((x) => x._id !== i._id))}>Remove</button>
        </div>
      ))}
      <h3>Total {money(cart.reduce((s, i) => s + i.qty * price(i), 0))}</h3>
      {user ? <>
        <textarea placeholder="Delivery address and phone" value={address} onChange={(e) => setAddress(e.target.value)} required />
        <button className="primary">Pay with Stripe</button>
      </> : <Link to="/login">Log in to pay</Link>}
      {error && <p className="error">{error}</p>}
    </form>
  );
}