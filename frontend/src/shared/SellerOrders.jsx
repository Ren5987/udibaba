import { useEffect, useState } from 'react';
import { api, money } from './api';

export default function SellerOrders({ heading }) {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const load = () => api('/orders').then(setOrders).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  return (<>
    <h2>{heading}</h2>
    {error && <p className="error">{error}</p>}
    {!orders.length && <p>No orders yet.</p>}
    {orders.map((o) => (
      <div className="panel wide" key={o._id}>
        <strong>{money(o.total)}, {o.status}, {new Date(o.createdAt).toLocaleDateString()}</strong>
        {o.items.map((i) => <div key={i._id}>{i.qty} × {i.title} ({i.shipped ? 'shipped' : 'not shipped'})</div>)}
        <p>{o.customer?.name}, {o.customer?.email}<br />{o.address}</p>
        {o.items.some((i) => !i.shipped) && (
          <button onClick={() => api(`/orders/${o._id}/ship`, 'PATCH').then(load)}>Mark as shipped</button>
        )}
      </div>
    ))}
  </>);
}