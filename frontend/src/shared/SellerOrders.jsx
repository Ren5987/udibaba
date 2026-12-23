import { useEffect, useState } from 'react';
import { api, money } from './api';

export default function SellerOrders({ heading }) {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const load = () => api('/orders').then(setOrders).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  return (<>
    <h2 className="m-0 mb-4 text-[2rem] font-bold text-violet-700">{heading}</h2>
    {error && <p className="m-0 mb-3 rounded-lg bg-red-50 px-3 py-2 text-red-700">{error}</p>}
    {!orders.length && <p className="m-0 opacity-60">No orders yet.</p>}
    {orders.map((o) => (
      <div key={o._id} className="mb-3 box-border rounded-xl border border-solid border-[#e3e0f5] bg-white p-4 shadow-[0_4px_14px_#6d28d914]">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <strong className="text-lg">{money(o.total)}</strong>
          <div className="flex items-center gap-2 text-sm">
            <span className="rounded-full bg-violet-50 px-2.5 py-1 font-bold capitalize text-violet-700">{o.status}</span>
            <span className="opacity-60">{new Date(o.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
        {o.items.map((i) => (
          <div key={i._id} className="flex justify-between gap-3 border-t border-solid border-[#f1effa] py-1.5 text-sm">
            <span>{i.qty} × {i.title}</span>
            <span className={i.shipped ? 'font-semibold text-green-600' : 'font-semibold text-amber-600'}>{i.shipped ? 'shipped' : 'not shipped'}</span>
          </div>
        ))}
        <p className="m-0 mt-2 text-sm opacity-70">Paid by {o.method || 'stripe'}<br />{o.customer?.name}, {o.customer?.email}<br />{o.address}</p>
        {o.items.some((i) => !i.shipped) && (
          <button
            className="mt-3 cursor-pointer rounded-md border-0 bg-violet-700 px-4 py-2 text-sm font-bold text-white hover:bg-violet-800"
            onClick={() => api(`/orders/${o._id}/ship`, 'PATCH').then(load)}
          >
            Mark as shipped
          </button>
        )}
      </div>
    ))}
  </>);
}