import { useState } from 'react';

export default function UserAvatar({ user, children }) {
  const [open, setOpen] = useState(false);
  const initial = (user.name || user.email || '?')[0].toUpperCase();

  const picture = (size) => user.photo
    ? <img src={user.photo} alt="" referrerPolicy="no-referrer" className={`${size} flex-none rounded-full object-cover`} />
    : <span className={`${size} flex flex-none items-center justify-center rounded-full bg-orange-100 font-bold text-[#e85d04]`}>{initial}</span>;

  return (<>
    <button type="button" onClick={() => setOpen(true)} className="flex cursor-pointer items-center gap-3 border-0 bg-transparent p-0 text-left [font:inherit] text-inherit">
      {picture('size-9')}
      <span>{children}</span>
    </button>

    {open && (
      <dialog
        ref={(d) => { if (d && !d.open) d.showModal(); }}
        onClose={() => setOpen(false)}
        className="m-auto w-[min(340px,calc(100vw-24px))] rounded-2xl border-0 bg-white p-6 text-center shadow-2xl backdrop:bg-slate-900/50"
      >
        <div className="flex justify-center">{picture('size-48 text-6xl')}</div>
        <h3 className="mb-1 mt-4 text-lg font-bold">{user.name}</h3>
        <p className="m-0 mb-4 text-sm text-slate-500">{user.email}</p>
        <button type="button" onClick={() => setOpen(false)} className="cursor-pointer rounded-full border-0 bg-[#e85d04] px-5 py-2 text-sm font-semibold text-white">Close</button>
      </dialog>
    )}
  </>);
}