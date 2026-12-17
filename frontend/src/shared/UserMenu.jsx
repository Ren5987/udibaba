import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api';

export default function UserMenu({ user, logout }) {
  const [count, setCount] = useState({ message: 0, rfq: 0 });

  useEffect(() => {
    const check = () => api('/notifications').then(setCount).catch(() => {});
    check();
    const timer = setInterval(check, 10000);
    window.addEventListener('messages-read', check);
    return () => { clearInterval(timer); window.removeEventListener('messages-read', check); };
  }, []);

  const total = count.message + count.rfq;
  const badge = (n) => n > 0 && <span className="badge">{n}</span>;

  return (
    <div className="drop">
      <button className="trigger" aria-label={`My account, ${total} unread`}>👤{badge(total)}</button>
      <div className="menu" onClick={() => document.activeElement.blur()}>
        <strong>Hi, {user.name}</strong>
        <Link to="/account">My TradeDock</Link>
        <Link to="/orders">Orders</Link>
        <Link to="/messages">Messages {badge(count.message)}</Link>
        <Link to="/rfqs">RFQs {badge(count.rfq)}</Link>
        {user.role === 'customer' && <Link to="/favorites">Favorites</Link>}
        <button className="link" onClick={logout}>Sign out</button>
      </div>
    </div>
  );
}