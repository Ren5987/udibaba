import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api';
import Social from './Social';
import VerifyEmail from './VerifyEmail';
import { passwordRules, PasswordChecklist } from './passwordRules';
import PasswordInput from './PasswordInput';

export default function Register({ login }) {
  const [error, setError] = useState('');
  const [password, setPassword] = useState('');

  const [pending, setPending] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const details = Object.fromEntries(new FormData(e.target));
    try {
      await api('/register', 'POST', details);
      setPending(details);
    } catch (err) { setError(err.message); }
  };

  if (pending) return <VerifyEmail details={pending} login={login} onBack={() => setPending(null)} />;

  return (
    <div className="regbox">
      <div className="left">
        <h2>Join Udibaba</h2>
        <ul>
          <li>Buy more, pay less per piece</li>
          <li>Message sellers directly</li>
          <li>Track every order</li>
        </ul>
        <Social login={login} setError={setError} width="300" />
      </div>
      <form className="right" onSubmit={submit}>
        <h1>Create account</h1>
        <label>Your name<input name="name" required /></label>
        <label>Email<input name="email" type="email" required /></label>
          <label>Password
          <PasswordInput name="password" value={password} onChange={(e) => setPassword(e.target.value)}
            {...passwordRules} placeholder="Create a strong password" autoComplete="new-password" required />
        </label>
        <PasswordChecklist password={password} />
        {error && <p className="error" role="alert">{error}</p>}
        <button className="go">Create account</button>
        <p>Already have an account? <Link to="/login">Sign in</Link></p>
      </form>
    </div>
  );
}