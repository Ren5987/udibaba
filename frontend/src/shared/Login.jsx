import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api';
import Social from './Social';
import ForgotPassword from './ForgotPassword';
import PasswordInput from './PasswordInput';

export default function Login({ login }) {
  const [error, setError] = useState('');
  const [forgot, setForgot] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try { login(await api('/login', 'POST', Object.fromEntries(new FormData(e.target)))); }
    catch (err) { setError(err.message); }
  };

  if (forgot) return <ForgotPassword login={login} onBack={() => setForgot(false)} />;
  return (
    <div className="shopauth">
      <div className="card">
        <h1>Sign in</h1>
        <form onSubmit={submit}>
          <label>Email
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>Password
            <PasswordInput name="password" autoComplete="current-password" required />
          </label>
            <button type="button" onClick={() => setForgot(true)} className="cursor-pointer self-end border-0 bg-transparent p-0 text-sm font-semibold text-orange-600 hover:underline">
            Forgot password?
          </button>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="go">Sign in</button>
        </form>
        <div className="divider"><span>or continue with</span></div>
        <Social login={login} setError={setError} width="320" />
      </div>
      <div className="divider"><span>New to Udibaba?</span></div>
      <Link className="outline" to="/register">Create your Udibaba account</Link>
    </div>
  );
}