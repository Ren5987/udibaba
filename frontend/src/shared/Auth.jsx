import { useEffect, useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { FaFacebook } from 'react-icons/fa';
import { api } from './api';

const roles = ['customer', 'retailer', 'manufacturer', 'wholesaler'];

export default function Auth({ login }) {
  const [step, setStep] = useState('start'); // start, password, role, details
  const [social, setSocial] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [error, setError] = useState('');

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

  const go = (next) => { setError(''); setStep(next); };

  const run = async (task) => {
    setError('');
    try { await task(); } catch (e) { setError(e.message); }
  };

  const socialLogin = (path, body) => run(async () => {
    const data = await api(path, 'POST', body);
    if (data.user.role) return login(data);
    localStorage.setItem('token', data.token);
    setSocial(true);
    go('role');
  });

  const facebook = () => {
  if (!window.FB) return setError('Facebook script did not load. Turn off Brave Shields for localhost.');
  if (!import.meta.env.VITE_FACEBOOK_APP_ID) return setError('App ID missing. Check .env and restart npm run dev.');
  setError('Opening Facebook…');
  window.FB.login(({ authResponse }) => {
    if (authResponse) socialLogin('/auth/facebook', { accessToken: authResponse.accessToken });
    else setError('Facebook login was closed or not allowed.');
  }, { scope: 'public_profile,email' });
};

  const chooseRole = (r) => {
    if (social) return run(async () => login(await api('/auth/role', 'POST', { role: r })));
    setRole(r);
    go('details');
  };

  const submit = (path, extra) => (e) => {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.target));
    run(async () => login(await api(path, 'POST', { email, ...extra, ...fields })));
  };

  const message = error && <p className="error" role="alert">{error}</p>;

  if (step === 'role') return (
    <div className="signin">
      <h1>Choose your account type</h1>
      {roles.map((r) => (
        <button key={r} className="social" onClick={() => chooseRole(r)}>
          I am a {r} ({r === 'customer' ? 'buy' : 'sell'} products)
        </button>
      ))}
      {message}
    </div>
  );

  if (step === 'password') return (
    <div className="signin">
      <h1>Log in</h1>
      <p>{email}</p>
      <form onSubmit={submit('/login')}>
        <input name="password" type="password" placeholder="Password" required autoFocus />
        <button className="go">Log in</button>
      </form>
      <button className="link" onClick={() => go('role')}>Create a new account</button>
      <button className="link" onClick={() => go('start')}>Back</button>
      {message}
    </div>
  );

  if (step === 'details') return (
    <div className="signin">
      <h1>Create {role} account</h1>
      <p>{email}</p>
      <form onSubmit={submit('/register', { role })}>
        <input name="name" placeholder="Name or business name" required />
        <input name="password" type="password" placeholder="Password" minLength="8" required />
        <button className="go">Create account</button>
      </form>
      <button className="link" onClick={() => go('role')}>Back</button>
      {message}
    </div>
  );

  return (
    <div className="signin">
      <h1>Sign in or create account</h1>
      <GoogleLogin
        locale="en" text="continue_with" size="large" width="360"
        onSuccess={({ credential }) => socialLogin('/auth/google', { credential })}
        onError={() => setError('Google sign-in failed')}
      />
      <button className="social" onClick={facebook}>
        <FaFacebook color="#1877f2" /> Continue with Facebook
      </button>
      <div className="or">OR</div>
      <form onSubmit={(e) => { e.preventDefault(); go('password'); }}>
        <input type="email" placeholder="Enter your email address" value={email}
          onChange={(e) => setEmail(e.target.value)} required />
        <button className="go">Continue</button>
      </form>
      {message}
    </div>
  );
}