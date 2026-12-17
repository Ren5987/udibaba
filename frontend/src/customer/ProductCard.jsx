import Description from '../shared/Description';
import { api, money } from '../shared/api';

export default function ProductCard({ p, user, cart, add, favorites, toggle }) {
  const inCart = cart.some((i) => i._id === p._id);
  const saved = favorites.some((i) => i._id === p._id);

  const inquire = async () => {
    if (!user) return alert('Please sign in first');
    const text = prompt(`Your question about ${p.title}`);
    if (!text) return;
    try {
      await api('/inquiries', 'POST', { type: 'message', productId: p._id, text });
      alert('Inquiry sent');
    } catch (e) { alert(e.message); }
  };

  return (
    <article>
      {p.image && <img src={p.image} alt={p.title} />}
      <h3>{p.title}</h3>
      <p className="muted">Sold by {p.retailer?.name}</p>
      <Description text={p.description} />
      <dl className="ladder">
        <div><dt>{p.moq}+ pieces</dt><dd>{money(p.price)}</dd></div>
        <div><dt>{p.bulkQty}+ pieces</dt><dd>{money(p.bulkPrice)}</dd></div>
      </dl>
      <button className="primary" disabled={p.stock < p.moq || inCart} onClick={() => add(p)}>
        {p.stock < p.moq ? 'Out of stock' : inCart ? 'In cart' : 'Add to cart'}
      </button>{' '}
      <button onClick={inquire}>Send inquiry</button>{' '}
      <button onClick={() => toggle(p)} aria-label="Favorite">{saved ? '♥' : '♡'}</button>
    </article>
  );
}