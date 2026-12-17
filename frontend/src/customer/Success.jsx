import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../shared/api';

export default function Success({ setCart }) {
  const [message, setMessage] = useState('Confirming your payment…');

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    api('/orders/confirm', 'POST', { order: p.get('order'), sessionId: p.get('session_id') })
      .then(() => { setCart([]); setMessage('Payment received. Your order is placed.'); })
      .catch((e) => setMessage(e.message));
  }, []);

  return <p>{message} <Link to="/orders">View orders</Link></p>;
}