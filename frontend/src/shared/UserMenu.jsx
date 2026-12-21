import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api';

export default function UserMenu({ user, logout }) {
  const [count, setCount] = useState({ message: 0, rfq: 0 });
  const customer = user.role === 'customer';
  const admin = Boolean(user.isAdmin);

  useEffect(() => {
    const check = () => api('/notifications').then(setCount).catch(() => {});
    check();
    const timer = setInterval(check, 3000);
    window.addEventListener('messages-read', check);
    return () => { clearInterval(timer); window.removeEventListener('messages-read', check); };
  }, []);

  const badge = (n) => n > 0 && <span className="badge">{n}</span>;
  const total = count.message + count.rfq;

  return (
    <div className="drop">
      <button className="trigger" aria-label={`My account, ${total} unread`}>👤{badge(total)}</button>
      <div className="menu" onClick={() => document.activeElement.blur()}>
        <strong>Hi, {user.name || user.email}</strong>

        {admin && <Link to="/admin">Admin dashboard</Link>}

        {customer && <>
          <Link to="/orders">My orders</Link>
          <Link to="/favorites">Favorites</Link>
          <Link to="/rfqs">RFQs {badge(count.rfq)}</Link>
          <Link to="/messages">Messages {badge(count.message)}</Link>
          <Link to="/account">My Account</Link>
        </>}

        {(customer || admin) && <button className="link" onClick={logout}>Logout</button>}
      </div>
    </div>
  );
}