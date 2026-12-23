import { useState } from 'react';
import { api } from './api';

const option = 'box-border flex w-full cursor-pointer items-center justify-center rounded-xl border border-solid px-4 py-3 text-sm font-bold';

export default function ProfilePhoto({ user, className = '' }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const initials = (user.name || user.email).split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

  const save = async (method, body) => {
    setBusy(true);
    setError('');
    try {
      const data = await api('/profile-photo', method, body);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      window.location.reload();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  const upload = (file) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return setError('The photo must be 2 MB or smaller');
    const body = new FormData();
    body.append('photo', file);
    save('POST', body);
  };

  const picture = user.photo
    ? <img src={user.photo} alt="" referrerPolicy="no-referrer" className="block size-full rounded-full object-cover" />
    : initials;

  return (<>
    <button type="button" aria-label="Profile photo options" onClick={() => setOpen(true)} className={`relative box-border flex flex-none cursor-pointer items-center justify-center rounded-full p-0 font-extrabold ${className}`}>
      {picture}
      <span className="absolute -right-1 -bottom-1 flex size-6 items-center justify-center rounded-full bg-white text-xs shadow">📷</span>
    </button>

    {open && (
      <dialog
        ref={(d) => { if (d && !d.open) d.showModal(); }}
        onClose={() => setOpen(false)}
        className="m-auto box-border w-[min(340px,calc(100vw-24px))] rounded-2xl border-0 bg-white p-6 text-center text-slate-900 shadow-2xl backdrop:bg-slate-900/50"
      >
        <h3 className="m-0 mb-4 text-lg font-bold">Profile photo</h3>
        <div className="mx-auto mb-5 flex size-32 items-center justify-center rounded-full bg-violet-100 text-4xl font-extrabold text-violet-700">{picture}</div>
        {error && <p className="m-0 mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <div className="flex flex-col gap-2">
          <label className={`${option} border-violet-700 bg-violet-700 text-white hover:bg-violet-800`}>
            {busy ? 'Please wait…' : user.photo ? 'Change photo' : 'Upload photo'}
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} className="sr-only" onChange={(e) => upload(e.target.files[0])} />
          </label>
          {user.photo && (
            <button type="button" disabled={busy} onClick={() => save('DELETE')} className={`${option} border-red-200 bg-white text-red-600 hover:bg-red-50`}>Remove photo</button>
          )}
          <button type="button" onClick={() => setOpen(false)} className={`${option} border-slate-200 bg-white text-slate-600 hover:bg-slate-50`}>Cancel</button>
        </div>
      </dialog>
    )}
  </>);
}