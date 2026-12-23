import { useEffect, useState } from 'react';
import { api, money } from '../shared/api';

const METHOD = { khalti: 'Khalti', esewa: 'eSewa', connectips: 'connectIPS', bank: 'Bank transfer', stripe: 'Card' };
const ICON = {
  khalti: ['K', 'bg-[#5c2d91]'],
  esewa: ['e', 'bg-[#60bb46]'],
  connectips: ['IPS', 'bg-[#0b5ca8]'],
  bank: ['🏦', 'bg-slate-600'],
};
const STATUS = {
  pending: { label: 'Payment pending', color: 'bg-amber-100 text-amber-700' },
  review: { label: 'Verifying payment', color: 'bg-blue-100 text-blue-700' },
  paid: { label: 'Paid', color: 'bg-green-100 text-green-700' },
};

export default function Orders({ heading = 'My orders' }) {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [bank, setBank] = useState({});
  const [ready, setReady] = useState({});
  const [changing, setChanging] = useState(null);
  const [files, setFiles] = useState({}); // chosen receipts, not sent yet
  const [busy, setBusy] = useState(false);

  const load = () => api('/orders?view=bought').then(setOrders).catch((e) => setError(e.message));
  useEffect(() => {
    load();
    api('/payment-methods').then((d) => { setBank(d.bank); setReady(d.methods); }).catch(() => {});
  }, []);

  const failed = (e) => { setError(e.message); load(); };
  const choose = (id, file) => setFiles((f) => ({ ...f, [id]: file }));

  const send = async (id) => {
    const body = new FormData();
    body.append('receipt', files[id]);
    setBusy(true);
    setError('');
    try {
      await api(`/orders/${id}/receipt`, 'POST', body);
      choose(id, null);
      await load();
    } catch (e) { failed(e); }
    setBusy(false);
  };

  const remove = (id) => {
    if (!window.confirm('Delete this order? Do not delete it if you have already sent money.')) return;
    setError('');
    api(`/orders/${id}`, 'DELETE').then(load).catch(failed);
  };

  const change = async (id, method) => {
    setBusy(true);
    setError('');
    try {
      const next = await api(`/orders/${id}/pay`, 'POST', { method });
      setChanging(null);
      if (next.bank) await load();
      else if (!next.fields) window.location.assign(next.url);
      else {
        const form = Object.assign(document.createElement('form'), { method: 'POST', action: next.url });
        Object.entries(next.fields).forEach(([name, value]) => {
          form.appendChild(Object.assign(document.createElement('input'), { type: 'hidden', name, value }));
        });
        document.body.appendChild(form);
        form.submit();
      }
    } catch (e) { failed(e); }
    setBusy(false);
  };

  return (
    <div className="mx-auto box-border w-full max-w-3xl">
      <h2 className="m-0 mb-5 text-3xl font-bold text-violet-700">{heading}</h2>
      {error && <p className="m-0 mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {!orders.length && <p className="m-0 rounded-xl bg-white p-8 text-center text-slate-500">No orders yet.</p>}

      {orders.map((o) => (
        <article key={o._id} className="mb-4 overflow-hidden rounded-xl border border-solid border-slate-200 bg-white shadow-sm">
          <header className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-5 py-3">
            <div>
              <div className="text-sm font-bold text-slate-800">Order #{o._id.slice(-8).toUpperCase()}</div>
              <div className="text-xs text-slate-500">{new Date(o.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} · {METHOD[o.method] || 'Card'}</div>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS[o.status]?.color}`}>{STATUS[o.status]?.label}</span>
          </header>

          <div className="px-5 py-2">
            {o.items.map((i) => (
              <div key={i._id} className="flex items-center justify-between gap-3 py-2">
                <div>
                  <div className="text-sm font-semibold text-slate-800">{i.title}</div>
                  <div className="text-xs text-slate-500">{i.qty} × {money(i.price)} · {i.shipped ? 'Shipped' : 'Not shipped'}</div>
                </div>
                <div className="text-sm font-bold text-slate-800">{money(i.qty * i.price)}</div>
              </div>
            ))}
          </div>

          {o.method === 'bank' && o.status === 'pending' && (
            <div className="mx-5 mb-4 rounded-lg border border-solid border-violet-200 bg-violet-50 p-4">
              {o.note && <p className="m-0 mb-3 text-sm font-semibold text-red-600">{o.note}</p>}
              <div className="mb-2 text-sm font-bold text-slate-800">Transfer to this account</div>
              {[['Bank', bank.name], ['Account name', bank.holder], ['Account number', bank.number], ['Remarks', o._id]].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3 py-1 text-sm">
                  <span className="text-slate-500">{label}</span>
                  <span className="break-all text-right font-semibold text-slate-800">{value}</span>
                </div>
              ))}

              <label className="mt-3 flex cursor-pointer flex-col items-center gap-1 rounded-lg border-2 border-dashed border-violet-300 bg-white px-3 py-4 text-center hover:border-violet-600">
                <span className="break-all text-sm font-bold text-violet-700">{files[o._id]?.name || 'Choose payment receipt'}</span>
                <span className="text-xs text-slate-500">{files[o._id] ? 'Click to choose a different file' : 'JPG, PNG or PDF, up to 5 MB'}</span>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="sr-only" onChange={(e) => choose(o._id, e.target.files[0])} />
              </label>
              <button type="button" disabled={!files[o._id] || busy} onClick={() => send(o._id)} className="mt-3 h-11 w-full cursor-pointer rounded-lg border-0 bg-violet-700 text-sm font-bold text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50">
                {busy ? 'Please wait…' : 'Send for verification'}
              </button>
            </div>
          )}

          {o.status === 'review' && <p className="m-0 mx-5 mb-4 rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-700">Receipt sent. We are verifying your payment.</p>}

          {o.status === 'pending' && (
            <div className="px-5 pb-4">
              <div className="flex flex-wrap justify-end gap-2">
                <button type="button" onClick={() => remove(o._id)} className="cursor-pointer rounded-lg border border-solid border-red-200 bg-white px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50">Delete order</button>
                <button type="button" onClick={() => setChanging(changing === o._id ? null : o._id)} className="cursor-pointer rounded-lg border border-solid border-violet-700 bg-white px-4 py-2 text-sm font-bold text-violet-700 hover:bg-violet-50">
                  {changing === o._id ? 'Cancel' : 'Change payment'}
                </button>
              </div>

              {changing === o._id && (
                <div className="mt-3 rounded-xl border border-solid border-slate-200 p-4">
                  <div className="mb-3 text-sm font-bold text-slate-800">Choose a payment method</div>
                  <div className="[display:grid] grid-cols-1 gap-3 sm:grid-cols-3">
                    {Object.keys(ICON).filter((m) => ready[m]).map((m) => (
                      <button key={m} type="button" disabled={busy} onClick={() => change(o._id, m)} className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 border-solid p-3 text-left transition hover:border-violet-600 hover:shadow-md disabled:opacity-50 ${o.method === m ? 'border-violet-600 bg-violet-50' : 'border-slate-200 bg-white'}`}>
                        <span className={`flex size-10 flex-none items-center justify-center rounded-full text-sm font-extrabold text-white ${ICON[m][1]}`}>{ICON[m][0]}</span>
                        <span className="flex flex-col">
                          <span className="text-sm font-bold text-slate-800">{METHOD[m]}</span>
                          {o.method === m && <span className="text-xs text-violet-700">Current</span>}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <footer className="flex justify-between border-0 border-t border-solid border-slate-100 px-5 py-3">
            <span className="text-sm text-slate-500">Order total</span>
            <span className="text-lg font-extrabold text-slate-900">{money(o.total)}</span>
          </footer>
        </article>
      ))}
    </div>
  );
}