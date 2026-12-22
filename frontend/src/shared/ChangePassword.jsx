import { useState } from 'react';
import { api } from './api';
import { toast } from './ui';
import { passwordRules, PasswordChecklist } from './passwordRules';

const field = 'box-border w-full rounded-lg border border-solid border-slate-300 px-3 py-2.5 text-sm';

export default function ChangePassword() {
  const [error, setError] = useState('');   
  const [password, setPassword] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const form = e.target;
    const data = Object.fromEntries(new FormData(form));
    if (data.password !== data.confirm) return setError('The new passwords do not match');
    try {
      await api('/change-password', 'POST', data);
      form.reset();
      setPassword('');
      toast('Password changed');
    } catch (err) { setError(err.message); }
  };

  return (
    <form onSubmit={submit} className="box-border flex flex-col gap-3 rounded-2xl border border-solid border-[#e3e0f5] bg-white px-6 py-5 shadow-[0_4px_14px_#6d28d914]">
      <h3 className="m-0 text-[1.05rem] font-bold">Change password</h3>
      <input name="current" type="password" placeholder="Current password" autoComplete="current-password" required className={field} />
      <input name="password" onChange={(e) => setPassword(e.target.value)} type="password" placeholder="New password (8+ characters)" minLength="8" autoComplete="new-password" required className={field} />
      <PasswordChecklist password={password} />      
      <input name="confirm" type="password" placeholder="Confirm new password" autoComplete="new-password" required className={field} />
      {error && <p className="m-0 text-sm text-red-600" role="alert">{error}</p>}
      <button className="cursor-pointer self-start rounded-lg border-0 bg-violet-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-violet-800">
        Update password
      </button>
    </form>
  );
}