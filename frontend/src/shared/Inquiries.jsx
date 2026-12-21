import { useEffect, useRef, useState } from 'react';
import { api } from './api';
import { useSearchParams } from 'react-router-dom';

const field = 'box-border w-full rounded-md border border-solid border-slate-300 bg-white px-3 py-2.5 text-sm font-normal text-[#102a43]';

export default function Inquiries({ user, type }) {
  const [list, setList] = useState([]);
  const [params] = useSearchParams();
  const [activeId, setActiveId] = useState(params.get('chat'));
  const [pending, setPending] = useState([]);
  const [error, setError] = useState('');
  const latest = useRef(0);
  const end = useRef(null);

  const load = async () => {
    const request = ++latest.current;
    try {
      const data = await api(`/inquiries?type=${type}`);
      if (request !== latest.current) return;
      setList(data);
      setError('');
      if (data.some((i) => i.unread?.includes(user.id))) {
        await api('/inquiries/read', 'POST', { type });
        window.dispatchEvent(new Event('messages-read'));
      }
    } catch (e) { setError(e.message); }
  };

  useEffect(() => {
    let timer, stopped = false;
    const poll = async () => {
      await load();
      if (!stopped) timer = setTimeout(poll, 1500);
    };
    poll();
    return () => { stopped = true; clearTimeout(timer); };
  }, [type]);

  const chat = list.find((i) => i._id === activeId) || list[0];
  const waiting = pending.filter((p) => p.chatId === chat?._id);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); },
    [chat?._id, chat?.replies.length, waiting.length]);

  const other = (i) => (i.buyer?._id === user.id ? i.seller : i.buyer);
  const title = (i) => other(i)?.name || 'All sellers';
  const canReply = type === 'message' || user.role !== 'customer';

  const send = async (e) => {
    e.preventDefault();
    const form = e.target;
    const text = form.elements.text.value.trim();
    if (!text) return;
    const msg = { id: Date.now(), chatId: chat._id, text };
    setPending((p) => [...p, msg]);
    form.reset();
    try {
      await api(`/inquiries/${msg.chatId}/reply`, 'POST', { text });
      await load();
    } catch (err) {
      setError(`Not sent: "${text}" (${err.message})`);
    }
    setPending((p) => p.filter((x) => x.id !== msg.id));
  };

  const post = async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
      await api('/inquiries', 'POST', { type, ...Object.fromEntries(new FormData(form)) });
      form.reset();
      load();
    } catch (err) { setError(err.message); }
  };

  const bubble = (key, mine, name, text, sending) => (
    <div
      key={key}
      className={`box-border max-w-3/4 break-words rounded-2xl px-3.5 py-2 ${mine ? 'self-end bg-violet-700 text-white' : 'self-start bg-slate-100'}`}
    >
      <small className="block text-xs opacity-70">{mine ? `You → ${title(chat)}` : `${name} → You`}</small>
      <div>{text}</div>
      {sending && <small className="block text-xs opacity-70">Sending…</small>}
    </div>
  );

  return (<>
    <h2 className="m-0 mb-4 text-[2rem] font-bold text-violet-700">{type === 'rfq' ? 'Requests for quotation' : 'Messages'}</h2>
    {error && <p className="m-0 mb-3 rounded-lg bg-red-50 px-3 py-2 text-red-700">{error}</p>}

    {type === 'rfq' && user.role === 'customer' && (
      <form onSubmit={post} className="mb-4 box-border flex flex-col gap-3 rounded-xl border border-solid border-[#e3e0f5] bg-white p-4 shadow-[0_4px_14px_#6d28d914]">
        <input name="subject" placeholder="Product you need" required className={field} />
        <textarea name="text" placeholder="Quantity and details" required className={`${field} min-h-24`} />
        <button className="w-full cursor-pointer rounded-md border-0 bg-violet-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-violet-800">Post request</button>
      </form>
    )}

    {!chat ? <p className="m-0 opacity-60">Nothing here yet.</p> : (
      <div className="flex h-[65vh] overflow-hidden rounded-xl border border-solid border-[#e3e0f5] bg-white shadow-[0_4px_14px_#6d28d914]">
        <aside className="w-[32%] flex-none overflow-y-auto border-0 border-r border-solid border-[#e3e0f5]">
          {list.map((i) => (
            <button
              key={i._id}
              onClick={() => setActiveId(i._id)}
              className={`flex w-full cursor-pointer flex-col items-start gap-0.5 rounded-none border-0 border-b border-solid border-slate-200 px-3 py-2.5 text-left ${i._id === chat._id ? 'bg-violet-50' : 'bg-white hover:bg-slate-50'}`}
            >
              <strong className="max-w-full truncate">{title(i)}</strong>
              <span className="max-w-full truncate text-[13px] opacity-70">{i.subject}</span>
              <span className="max-w-full truncate text-[13px] opacity-70">{i.replies.at(-1)?.text || i.text}</span>
            </button>
          ))}
        </aside>

        <section className="flex min-w-0 flex-1 flex-col">
          <header className="border-0 border-b border-solid border-[#f1effa] p-3">
            <strong>{title(chat)}</strong> {other(chat) && `(${other(chat).role})`} · {chat.subject}
          </header>
          <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto p-3">
            {bubble('first', chat.buyer?._id === user.id, chat.buyer?.name, chat.text)}
            {chat.replies.map((r) => bubble(r._id, r.from === user.id, r.name, r.text))}
            {waiting.map((p) => bubble(p.id, true, user.name, p.text, true))}
            <div ref={end} />
          </div>
          {canReply && (
            <form key={chat._id} onSubmit={send} className="flex gap-2 border-0 border-t border-solid border-[#e3e0f5] p-3">
              <input name="text" placeholder="Type a message" autoComplete="off" required className={`${field} min-w-0 flex-1`} />
              <button className="cursor-pointer rounded-md border-0 bg-violet-700 px-5 py-2 text-sm font-bold text-white hover:bg-violet-800">Send</button>
            </form>
          )}
        </section>
      </div>
    )}
  </>);
}