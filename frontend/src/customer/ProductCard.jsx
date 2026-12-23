import { Link, useNavigate } from 'react-router-dom';
import CardImage from '../shared/CardImage';
import { api, money } from '../shared/api';
import { toast, promptBox } from '../shared/ui';

export default function ProductCard({ p, user, cart, add, favorites, toggle }) {
  const nav = useNavigate();
  const inCart = cart.some((i) => i._id === p._id);
  const saved = favorites.some((i) => i._id === p._id);

  // Clicking anywhere on the card opens the product page, except on its own buttons and links
  const open = (e) => {
    if (e.target.closest('a, button, input, textarea, select, video')) return;
    nav(`/product/${p._id}`);
  };

  const inquire = async () => {
    if (!user) return toast('Please sign in to message the seller', 'info');
    const text = await promptBox({
      title: `Message ${p.retailer?.name || 'the seller'}`,
      message: `Ask about "${p.title}": price, stock, delivery or anything else.`,
      placeholder: 'Write your message…',
      confirmText: 'Send message',
      multiline: true,
    });
    if (!text) return;
    try {
      await api('/inquiries', 'POST', { type: 'message', productId: p._id, text: `${text}\n\nProduct: ${window.location.origin}/product/${p._id}` });
      toast('Message sent. You will see the reply under Messages.');
    } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <article className="product-card" onClick={open}>
      <CardImage product={p} />
      <h3 className="product-title">
        <Link to={`/product/${p._id}`} title={p.title} className="text-inherit no-underline">{p.title}</Link>
      </h3>
      <div className="product-price">{money(p.bulkPrice)} - {money(p.price)}</div>
      <div className="product-meta">MOQ: {p.moq} pieces</div>
      <div className="product-meta">{p.bulkQty}+ pieces: {money(p.bulkPrice)}</div>
      <div className="product-seller">{p.retailer?.name}</div>
      <div className="product-actions">
        <button
          className="primary"
          disabled={p.stock < p.moq || inCart}
          onClick={() => { add(p); toast(`${p.title} added to your cart`); }}
        >
          {p.stock < p.moq ? 'Out of stock' : inCart ? 'In cart' : 'Add to cart'}
        </button>
        <button onClick={inquire}>Inquire</button>
        <button onClick={() => toggle(p)} aria-label="Favorite">{saved ? '♥' : '♡'}</button>
      </div>
    </article>
  );
}