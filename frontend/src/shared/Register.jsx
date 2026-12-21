import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api';
import Social from './Social';

export default function Register({ login }) {
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try { login(await api('/register', 'POST', Object.fromEntries(new FormData(e.target)))); }
    catch (err) { setError(err.message); }
  };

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
          <input name="password" type="password" minLength="8" placeholder="At least 8 characters" required />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="go">Create account</button>
        <p>Already have an account? <Link to="/login">Sign in</Link></p>
      </form>
    </div>
  );
}