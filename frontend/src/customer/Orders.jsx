import { useEffect, useState } from 'react';
import { api, money } from '../shared/api';

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => { api('/orders').then(setOrders).catch((e) => setError(e.message)); }, []);

  return (<>
    <h2>My orders</h2>
    {error && <p className="error">{error}</p>}
    {!orders.length && <p>No orders yet.</p>}
    {orders.map((o) => (
      <div className="panel wide" key={o._id}>
        <strong>{money(o.total)}, {o.status}, {new Date(o.createdAt).toLocaleDateString()}</strong>
        {o.items.map((i) => <div key={i._id}>{i.qty} × {i.title} ({i.shipped ? 'shipped' : 'not shipped'})</div>)}
      </div>
    ))}
  </>);
}