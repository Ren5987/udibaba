import { useEffect, useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { FaFacebook } from 'react-icons/fa';
import { api } from './api';
import PasswordInput from './PasswordInput';
import { passwordRules, PasswordChecklist } from './passwordRules';

const input = 'box-border w-full rounded-md border border-solid border-slate-300 px-3 py-2.5 text-sm';

export default function Social({ login, setError, width = '300' }) {
  const [step, setStep] = useState(null);
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState('');

  useEffect(() => {
    window.fbAsyncInit = () =>
      window.FB.init({ appId: import.meta.env.VITE_FACEBOOK_APP_ID, version: 'v23.0' });
    if (!document.getElementById('fb-sdk')) {
      const s = document.createElement('script');
      s.id = 'fb-sdk';
      s.src = 'https://connect.facebook.net/en_US/sdk.js';
      document.body.appendChild(s);
    }
  }, []);

  const go = async (path, body) => {
    setError('');
    setProblem('');
    setPassword('');
    try { setStep(await api(path, 'POST', body)); }
    catch (e) { setError(e.message); }
  };

  const confirm = async (e) => {
    e.preventDefault();
    setProblem('');
    const code = new FormData(e.target).get('code');
    const path = step.step === 'create' ? '/auth/social-setup' : '/auth/social-password';
    try { login(await api(path, 'POST', { ticket: step.ticket, password, code })); }
    catch (err) { setProblem(err.message); }
  };

  const facebook = () => {
    if (!window.FB) return setError('Facebook is still loading. Try again.');
    window.FB.login(({ authResponse }) => {
      if (authResponse) go('/auth/facebook', { accessToken: authResponse.accessToken });
    }, { scope: 'public_profile,email' });
  };

  const creating = step?.step === 'create';

  return (<>
    <GoogleLogin
      locale="en" text="continue_with" size="large" width={width}
      onSuccess={({ credential }) => go('/auth/google', { credential })}
      onError={() => setError('Google sign-in failed')}
    />
    <button type="button" className="social" onClick={facebook}>
      <FaFacebook color="#1877f2" /> Continue with Facebook
    </button>

    {step && (
      <dialog
        ref={(d) => { if (d && !d.open) d.showModal(); }}
        onClose={() => setStep(null)}
        className="m-auto box-border w-[min(360px,calc(100vw-24px))] rounded-2xl border-0 bg-white p-6 text-slate-900 shadow-2xl backdrop:bg-slate-900/50"
      >
        <h3 className="m-0 mb-1 text-lg font-bold">{creating ? 'Verify and create a password' : 'Enter your password'}</h3>
        <p className="m-0 mb-4 text-sm text-slate-500">
          {creating ? `We emailed a code to ${step.email}.` : `Your Udibaba password for ${step.email}.`}
        </p>
        <form onSubmit={confirm} className="flex flex-col gap-3">
          {creating && <input name="code" placeholder="6-digit code" inputMode="numeric" maxLength={6} required className={input} />}
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} {...(creating ? passwordRules : {})}
            placeholder={creating ? 'Create a password' : 'Password'} autoComplete={creating ? 'new-password' : 'current-password'} required />
          {creating && <PasswordChecklist password={password} />}
          {problem && <p className="error m-0 text-sm" role="alert">{problem}</p>}
          <button className="go">Continue</button>
          <button type="button" onClick={() => setStep(null)} className="cursor-pointer border-0 bg-transparent text-sm text-slate-500">Cancel</button>
        </form>
      </dialog>
    )}
  </>);
}