import { useState } from 'react';
import { api } from './api';
import { confirmBox } from './ui';

const field = 'box-border w-full rounded-lg border border-solid border-slate-300 bg-white px-3 py-2.5 text-sm';

export default function DeleteAccount() {
  const [password, setPassword] = useState('');
  const [word, setWord] = useState('');
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const ok = await confirmBox({
      title: 'Permanently delete your account?',
      message: 'Your account, products, reviews and messages will be erased. This cannot be undone.',
      confirmText: 'Delete forever',
      danger: true,
    });
    if (!ok) return;
    try {
      await api('/delete-account', 'POST', { password, confirm: word });
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.assign('/');
    } catch (err) { setError(err.message); }
  };

  return (
    <form onSubmit={submit} className="box-border flex flex-col gap-3 rounded-2xl border border-solid border-red-300 bg-red-50 px-6 py-5">
      <h3 className="m-0 text-[1.05rem] font-bold text-red-700">⚠️ Delete account</h3>
      <p className="m-0 text-sm text-red-700">
        <strong>Warning: this is permanent.</strong> Your account, products, reviews and messages will be erased and cannot be recovered. Order records are kept.
      </p>
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
        placeholder="Password (leave empty for Google or Facebook accounts)" autoComplete="current-password" className={field} />
      <input value={word} onChange={(e) => setWord(e.target.value)} placeholder="Type DELETE to confirm" required className={field} />
      {error && <p className="m-0 text-sm font-semibold text-red-700" role="alert">{error}</p>}
      <button disabled={word !== 'DELETE'} className="cursor-pointer self-start rounded-lg border-0 bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50">
        Delete my account
      </button>
    </form>
  );
}