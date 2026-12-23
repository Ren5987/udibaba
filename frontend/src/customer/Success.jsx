import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../shared/api';

export default function Success({ setCart }) {
  const [message, setMessage] = useState('Confirming your payment…');

  useEffect(() => {
    const params = Object.fromEntries(new URLSearchParams(window.location.search));
    api('/orders/confirm', 'POST', params)
      .then(() => { setCart([]); setMessage('Payment received. Your order is placed.'); })
      .catch((e) => setMessage(e.message));
  }, []);

  return <p>{message} <Link to="/orders">View orders</Link></p>;
}