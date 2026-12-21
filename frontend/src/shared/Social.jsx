import { useEffect } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { FaFacebook } from 'react-icons/fa';
import { api } from './api';

export default function Social({ login, setError, width = '300' }) {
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
    try { login(await api(path, 'POST', body)); }
    catch (e) { setError(e.message); }
  };

  const facebook = () => {
    if (!window.FB) return setError('Facebook is still loading. Try again.');
    window.FB.login(({ authResponse }) => {
      if (authResponse) go('/auth/facebook', { accessToken: authResponse.accessToken });
    }, { scope: 'public_profile,email' });
  };

  return (<>
    <GoogleLogin
      locale="en" text="continue_with" size="large" width={width}
      onSuccess={({ credential }) => go('/auth/google', { credential })}
      onError={() => setError('Google sign-in failed')}
    />
    <button type="button" className="social" onClick={facebook}>
      <FaFacebook color="#1877f2" /> Continue with Facebook
    </button>
  </>);
}