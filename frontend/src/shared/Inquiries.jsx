import { useEffect, useState } from 'react';
import { api } from './api';

export default function Inquiries({ user, type }) {
  const [list, setList] = useState([]);
  const [error, setError] = useState('');
  const buyer = user.role === 'customer';

  const load = async () => {
    try {
      setList(await api(`/inquiries?type=${type}`));
      await api('/inquiries/read', 'POST', { type });
      window.dispatchEvent(new Event('messages-read'));
    } catch (e) { setError(e.message); }
  };
  useEffect(() => {
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [type]);

  const send = async (e, path) => {
    e.preventDefault();
    const form = e.target;
    try {
      await api(path, 'POST', { type, ...Object.fromEntries(new FormData(form)) });
      form.reset();
      setError('');
      load();
    } catch (err) { setError(err.message); }
  };

  return (<>
    <h2>{type === 'rfq' ? 'Requests for quotation' : 'Messages'}</h2>
    {error && <p className="error">{error}</p>}
    {type === 'rfq' && buyer && (
      <form className="panel wide" onSubmit={(e) => send(e, '/inquiries')}>
        <input name="subject" placeholder="Product you need" required />
        <textarea name="text" placeholder="Quantity and details" required />
        <button className="primary">Post request</button>
      </form>
    )}
    {!list.length && <p>Nothing here yet.</p>}
    {list.map((i) => (
      <div className="panel wide" key={i._id}>
        <strong>{i.subject}</strong>
        <p className="muted">From {i.buyer?.name} ({i.buyer?.role}){i.seller && ` to ${i.seller.name} (${i.seller.role})`}</p>
        <p>{i.text}</p>
        {i.replies.map((r) => <p key={r._id}><b>{r.name}:</b> {r.text}</p>)}
        {!(buyer && type === 'rfq') && (
          <form className="row" onSubmit={(e) => send(e, `/inquiries/${i._id}/reply`)}>
            <input name="text" placeholder="Write a reply" required />
            <button>Send</button>
          </form>
        )}
      </div>
    ))}
  </>);
}