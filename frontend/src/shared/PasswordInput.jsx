import { useState } from 'react';
import { FaEye, FaEyeSlash } from 'react-icons/fa';

export default function PasswordInput(props) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative block w-full">
      <input {...props} type={show ? 'text' : 'password'} style={{ width: '100%', boxSizing: 'border-box', paddingRight: 44 }} />
      <button
        type="button"
        aria-label={show ? 'Hide password' : 'Show password'}
        onClick={() => setShow(!show)}
        className="absolute top-1/2 right-2 flex -translate-y-1/2 cursor-pointer text-slate-500 hover:text-slate-800"
        style={{ width: 'auto', margin: 0, padding: 6, border: 0, background: 'transparent' }}
      >
        {show ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
      </button>
    </span>
  );
}