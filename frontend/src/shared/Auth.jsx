import { useState } from 'react';
import { api } from './api';

export default function Auth({ login, type }) {
  const [isNew, setNew] = useState(Boolean(type));
  const [role, setRole] = useState(type || 'customer');
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    try { login(await api(isNew ? '/register' : '/login', 'POST', Object.fromEntries(new FormData(e.target)))); }
    catch (err) { setError(err.message); }
  };

  return (
    <form className="panel" onSubmit={submit}>
      <h2>{isNew ? `Create ${role} account` : 'Log in'}</h2>
      {isNew && <>
        <div className="roles">
          {['customer', 'retailer', 'manufacturer', 'wholesaler'].map((r) => (
            <button type="button" key={r} aria-pressed={role === r} onClick={() => setRole(r)}>{r}</button>
          ))}
        </div>
        <input type="hidden" name="role" value={role} />
        <input name="name" placeholder="Name or business name" required />
      </>}
      <input name="email" type="email" placeholder="Email" required />
      <input name="password" type="password" placeholder="Password" minLength="8" required />
      {error && <p className="error">{error}</p>}
      <button className="primary">{isNew ? 'Create account' : 'Log in'}</button>
      <button type="button" className="link" onClick={() => setNew(!isNew)}>
        {isNew ? 'I already have an account' : 'Create a new account'}
      </button>
    </form>
  );
}