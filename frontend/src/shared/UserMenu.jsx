import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api';

export default function UserMenu({ user, logout }) {
  const [count, setCount] = useState({ message: 0, rfq: 0 });
  const [broken, setBroken] = useState(null); // photo link that failed to load
  const customer = user.role === 'customer';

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
      <button className="trigger" aria-label={`My account, ${total} unread`}>
        {user.photo && broken !== user.photo
          ? <img src={user.photo} alt="" referrerPolicy="no-referrer" onError={() => setBroken(user.photo)} className="inline-block size-8 rounded-full object-cover align-middle" />
          : '👤'}
        {badge(total)}
      </button>
      <div className="menu" onClick={() => document.activeElement.blur()}>
        <strong>Hi, {user.name}</strong>

        {customer && <>
          <Link to="/orders">My orders</Link>
          <Link to="/favorites">Favorites</Link>
          <Link to="/rfqs">RFQs {badge(count.rfq)}</Link>
          <Link to="/messages">Messages {badge(count.message)}</Link>
          <Link to="/account">My Account</Link>
          {user.isAdmin && <Link to="/admin">Seller verifications</Link>}
        </>}

        <button className="link" onClick={logout}>Logout</button>
      </div>
    </div>
  );
}