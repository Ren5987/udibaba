import { useState } from 'react';
import { api } from './api';

const linkBtn = 'cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-slate-600 hover:text-orange-600 hover:underline';

export default function VerifyEmail({ details, login, onBack }) {
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');

  const run = async (task) => {
    setMessage('');
    try { await task(); } catch (e) { setMessage(e.message); }
  };
  const verify = (e) => {
    e.preventDefault();
    run(async () => login(await api('/verify-email', 'POST', { ...details, code })));
  };
  const resend = () => run(async () => {
    await api('/register', 'POST', details);
    setMessage('A new code was sent.');
  });

  return (
    <div className="mx-auto my-10 box-border w-full max-w-md rounded-2xl border border-solid border-slate-200 bg-white p-8 text-center shadow-[0_8px_30px_#0f172a14]">
      <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-orange-50 text-3xl">✉️</div>
      <h1 className="m-0 text-2xl font-bold text-[#102a43]">Check your email</h1>
      <p className="mb-6 mt-2 text-sm text-slate-500">
        Enter the 6-digit code sent to
        <strong className="mt-1 block break-all text-[#102a43]">{details.email}</strong>
      </p>

      <form onSubmit={verify} className="flex flex-col gap-4">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-label="6-digit code"
          maxLength={6}
          placeholder="••••••"
          required
          autoFocus
          className="box-border w-full rounded-xl border border-solid border-slate-300 bg-slate-50 px-4 py-3 text-center text-2xl font-bold tracking-[0.5em] text-[#102a43] outline-none focus:border-orange-500 focus:bg-white focus:shadow-[0_0_0_3px_#f9731626]"
        />
        <button className="w-full cursor-pointer rounded-full border-0 bg-orange-600 px-4 py-3 text-base font-bold text-white transition hover:bg-orange-700">
          Verify
        </button>
      </form>

      {message && <p role="status" className="mb-0 mt-4 rounded-lg bg-orange-50 px-3 py-2 text-sm text-orange-800">{message}</p>}

      <div className="mt-5 flex items-center justify-between">
        <button type="button" className={linkBtn} onClick={onBack}>← Back</button>
        <button type="button" className={linkBtn} onClick={resend}>Resend code</button>
      </div>
    </div>
  );
}