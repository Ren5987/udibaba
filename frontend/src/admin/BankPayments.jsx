import { useEffect, useState } from 'react';
import { api, money } from '../shared/api';

export default function BankPayments() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const load = () => api('/payments/bank').then(setOrders).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const view = async (id) => {
    const res = await fetch(`/api/payments/${id}/receipt`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
    if (!res.ok) return setError('Could not open the receipt');
    window.location.assign(URL.createObjectURL(await res.blob()));
  };
  const decide = (id, approve) => api(`/payments/${id}`, 'PATCH', { approve }).then(load).catch((e) => setError(e.message));

  return (<>
    <h2>Bank payments to check</h2>
    {error && <p className="error">{error}</p>}
    {!orders.length && <p>Nothing waiting.</p>}
    {orders.map((o) => (
      <div className="panel wide" key={o._id}>
        <strong>{money(o.total)}, {o.customer?.name} ({o.customer?.email})</strong>
        <div>Order {o._id}</div>
        <button onClick={() => view(o._id)}>View receipt</button>
        <button onClick={() => decide(o._id, true)}>Approve</button>
        <button onClick={() => decide(o._id, false)}>Reject</button>
      </div>
    ))}
  </>);
}