import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import adminApi from './adminApi';
import './admin.css';

const AdminLogin = () => {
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
      const res = await adminApi.post('/admin/login', { email, password });
      localStorage.setItem('glf_admin_token', res.data.data.token);
      localStorage.setItem('glf_admin_name', res.data.data.fullName || 'Admin');
      navigate('/admin');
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
        <h2>Admin Portal</h2>
        <p>Give Laurels Foundation — GTST+ Administration</p>
        {error && <div className="adm-login-err">{error}</div>}
        <input type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  );
};

export default AdminLogin;
