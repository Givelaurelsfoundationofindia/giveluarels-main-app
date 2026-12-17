import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import bdmApi from './bdmApi';
import '../admin/admin.css';

// Mirrors frontend/src/admin/AdminLogin.jsx — same design system
// (adm-login-root/adm-login-card classes from admin.css), just talking to
// /api/bdm/login instead of /api/admin/login and storing the token under
// its own localStorage key so BDM and admin sessions never collide.
const BdmLogin = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await bdmApi.post('/bdm/login', { email, password });
      const data = res.data.data;
      localStorage.setItem('glf_bdm_token', data.token);
      localStorage.setItem('glf_bdm_name', data.fullName || 'BDM');
      localStorage.setItem('glf_bdm_code', data.bdmCode || '');
      localStorage.setItem('glf_bdm_cash_enabled', data.cashPaymentEnabled ? 'true' : 'false');
      navigate('/bdm/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed — check your connection');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="adm-login-root">
      <form className="adm-login-card" onSubmit={handleSubmit}>
        <img loading="lazy" src="/images/gtst-logo1.png" alt="GTST+" onError={(e) => (e.target.style.display = 'none')} />
        <h2>BDM Portal</h2>
        <p>Give Laurels Foundation — Business Development Manager</p>
        {error && <div className="adm-login-err">{error}</div>}
        <input type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  );
};

export default BdmLogin;
