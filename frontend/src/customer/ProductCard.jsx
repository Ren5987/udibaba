import { Link, useNavigate } from 'react-router-dom';
import Description from '../shared/Description';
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
      await api('/inquiries', 'POST', { type: 'message', productId: p._id, text });
      toast('Message sent. You will see the reply under Messages.');
    } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <article className="cursor-pointer self-start" onClick={open}>
      <CardImage product={p} />
      <h3 className="m-0 my-2 line-clamp-2 min-h-[3rem] break-words text-lg leading-6">
        <Link to={`/product/${p._id}`} title={p.title} className="text-inherit no-underline hover:underline">{p.title}</Link>
      </h3>
      <p className="muted">Sold by {p.retailer?.name}</p>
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
      <button onClick={inquire}>Send inquiry</button>{' '}
      <button onClick={() => toggle(p)} aria-label="Favorite">{saved ? '♥' : '♡'}</button>
    </article>
  );
}