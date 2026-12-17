import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import bdmApi from '../../../bdm/bdmApi';
import { MobileInput, MobileButton } from '../../components';
import '../../styles/mobile.css';

// Same POST /bdm/login call and localStorage keys as the desktop
// BdmLogin.jsx - same JWT, same session, no second BDM auth system.
export default function MobileBdmLogin() {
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
    <div className="mobile-app" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', padding: 20 }}>
      <div style={{ width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <img src="/LOGO.png" alt="Give Laurels Foundation" style={{ height: 64, marginBottom: 12 }} />
          <p className="mobile-text-screen-title">BDM Portal</p>
          <p className="mobile-text-caption">Business Development Manager Login</p>
        </div>
        <form onSubmit={handleSubmit}>
          <MobileInput label="Email Address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
          <MobileInput label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          {error && <p className="mobile-text-error" style={{ marginBottom: 16 }}>{error}</p>}
          <MobileButton type="submit" loading={busy}>Sign In</MobileButton>
        </form>
      </div>
    </div>
  );
}
