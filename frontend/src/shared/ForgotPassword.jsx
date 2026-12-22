import { useState } from 'react';
import { api } from './api';
import { passwordRules, PasswordChecklist } from './passwordRules';

const STEPS = ['email', 'code', 'password'];
const field = 'box-border w-full rounded-xl border border-solid border-slate-300 bg-white px-4 py-3 text-base font-normal text-[#102a43] outline-none transition focus:border-orange-500 focus:shadow-[0_0_0_3px_#f9731626]';
const labelCls = 'flex flex-col gap-1.5 text-sm font-semibold text-[#102a43]';

export default function ForgotPassword({ login, onBack }) {
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (step === 'email') {
        await api('/forgot-password', 'POST', { email });
        setStep('code');
      } else if (step === 'code') {
        await api('/verify-reset-code', 'POST', { email, code });
        setStep('password');
      } else return login(await api('/reset-password', 'POST', { email, code, password }));
    } catch (err) { setError(err.message); }
    setBusy(false);
  };

  const at = STEPS.indexOf(step);
  const [icon, title, text, button] = {
    email: ['🔑', 'Forgot your password?', 'Enter your email and we will send you a 6-digit code.', 'Send code'],
    code: ['✉️', 'Check your email', `If ${email} has an account, we've emailed it.`, 'Verify code'],
    password: ['🔒', 'Set a new password', 'Choose a strong password you have not used before.', 'Set new password'],
  }[step];

  return (
    <div className="mx-auto my-10 box-border w-full max-w-md rounded-2xl border border-solid border-slate-200 bg-white p-8 shadow-[0_10px_40px_#0f172a14]">
      <div className="mb-6 flex gap-2" aria-label={`Step ${at + 1} of 3`}>
        {STEPS.map((s, i) => <span key={s} className={`h-1.5 flex-1 rounded-full ${i <= at ? 'bg-orange-600' : 'bg-slate-200'}`} />)}
      </div>

      <div className="mb-6 text-center">
        <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-orange-50 text-3xl">{icon}</div>
        <h1 className="m-0 text-2xl font-bold text-[#102a43]">{title}</h1>
        <p className="mb-0 mt-2 break-words text-sm text-slate-500">{text}</p>
      </div>

      <form onSubmit={submit} className="flex flex-col gap-4">
        {step === 'email' && (
          <label key="email" className={labelCls}>Email address
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com" autoComplete="email" required autoFocus className={field} />
          </label>
        )}
        {step === 'code' && (
          <input key="code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            inputMode="numeric" autoComplete="one-time-code" aria-label="6-digit code" maxLength={6}
            placeholder="••••••" required autoFocus className={`${field} text-center text-2xl font-bold tracking-[0.5em]`} />
        )}
        {step === 'password' && (<>
          <label key="password" className={labelCls}>New password
            <input type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password" required autoFocus {...passwordRules} className={field} />
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="m-0 size-4 accent-orange-600" />
            Show password
          </label>
          <PasswordChecklist password={password} />
        </>)}

        {error && <p className="m-0 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}

        <button disabled={busy} className="w-full cursor-pointer rounded-full border-0 bg-orange-600 px-4 py-3 text-base font-bold text-white transition hover:bg-orange-700 disabled:cursor-wait disabled:opacity-60">
          {busy ? 'Please wait…' : button}
        </button>
      </form>

      <div className="mt-6 text-center">
        <button type="button" onClick={onBack} className="cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-slate-600 hover:text-orange-600 hover:underline">
          ← Back to sign in
        </button>
      </div>
    </div>
  );
}