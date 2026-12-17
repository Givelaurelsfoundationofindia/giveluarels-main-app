import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axiosInstance from '../../../services/axiosConfig';
import { devError } from '../../../utils/logger';
import { clearStudentNativeSession } from '../../../utils/nativeSession';
import { MobileInput, MobileButton, MobileModal, MobileLoader } from '../../components';
import '../../styles/mobile.css';

// Same endpoints/payloads as the desktop LoginPage.js — POST /auth/login
// {aadhaarNumber, password}, and the forgot-password OTP chain
// (/auth/forgot-password/send-otp -> verify-otp -> reset). No backend or
// auth-logic change; only the presentation differs.
export default function MobileLogin() {
  const navigate = useNavigate();
  const [aadhaar, setAadhaar] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [forgotAadhaar, setForgotAadhaar] = useState('');
  const [forgotMobile, setForgotMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [requestId, setRequestId] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [forgotBusy, setForgotBusy] = useState(false);
  const [devOtpMode, setDevOtpMode] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem('studentLoggedIn') === 'true') {
      navigate('/student/dashboard');
    }
  }, [navigate]);

  const resetForgot = () => {
    setStep(1); setForgotAadhaar(''); setForgotMobile(''); setOtp('');
    setRequestId(''); setNewPassword(''); setConfirmPassword('');
    setForgotError(''); setForgotSuccess(''); setDevOtpMode(false);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    const cleanAadhaar = aadhaar.replace(/\D/g, '');
    if (cleanAadhaar.length !== 12) { setError('Please enter a valid 12-digit Aadhaar number'); return; }
    if (!password) { setError('Please enter your password'); return; }

    setLoading(true);
    try {
      const res = await axiosInstance.post('/auth/login', { aadhaarNumber: cleanAadhaar, password });
      if (res.data.success) {
        const data = res.data.data;
        clearStudentNativeSession(); // clear any stale native mirror before writing a fresh session
        sessionStorage.setItem('studentLoggedIn', 'true');
        sessionStorage.setItem('studentName', data.fullName || 'Student');
        sessionStorage.setItem('hallTicketNumber', data.hallTicketNumber || '');
        sessionStorage.setItem('studentClass', data.classLevel || '');
        sessionStorage.setItem('aadhaarNumber', cleanAadhaar);
        sessionStorage.setItem('studentEmail', data.email || '');
        sessionStorage.setItem('studentMobile', data.mobile || '');
        sessionStorage.setItem('schoolName', data.schoolName || '');
        sessionStorage.setItem('registrationId', data.registrationId || '');
        const isPaid = data.paymentStatus === 'SUCCESS' || data.paymentStatus === 'COMPLETED' || data.stepCompletedPayment === true;
        if (isPaid) {
          sessionStorage.setItem('paymentCompleted', 'true');
          sessionStorage.setItem('paymentStatus', 'SUCCESS');
        } else {
          sessionStorage.removeItem('paymentCompleted');
          sessionStorage.setItem('paymentStatus', data.paymentStatus || 'PENDING');
        }
        if (data.token) sessionStorage.setItem('authToken', data.token);
        navigate('/student/dashboard');
      } else {
        setError(res.data.message || 'Invalid credentials. Please try again.');
      }
    } catch (err) {
      devError('Mobile login error:', err);
      setError(err.response?.data?.message || (err.request ? 'Network error. Please check your connection.' : 'Login failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const sendForgotOtp = async (e) => {
    e?.preventDefault();
    setForgotError(''); setForgotSuccess('');
    const cleanAadhaar = forgotAadhaar.replace(/\D/g, '');
    const cleanMobile = forgotMobile.replace(/\D/g, '');
    if (cleanAadhaar.length !== 12) { setForgotError('Please enter a valid 12-digit Aadhaar number'); return; }
    if (cleanMobile.length !== 10) { setForgotError('Please enter a valid 10-digit mobile number'); return; }

    setForgotBusy(true);
    try {
      const res = await axiosInstance.post('/auth/forgot-password/send-otp', { aadhaarNumber: cleanAadhaar, mobile: cleanMobile });
      if (res.data.success) {
        setRequestId(res.data.data?.requestId || res.data.data?.referenceId || '');
        setDevOtpMode((res.data.message || '').includes('DEV mode'));
        setForgotSuccess(res.data.message || 'OTP sent successfully.');
        setStep(2);
      } else {
        setForgotError(res.data.message || 'Failed to send OTP.');
      }
    } catch (err) {
      setForgotError(err.response?.data?.message || 'Failed to send OTP. Please try again.');
    } finally {
      setForgotBusy(false);
    }
  };

  const verifyForgotOtp = async (e) => {
    e?.preventDefault();
    setForgotError(''); setForgotSuccess('');
    if (!/^\d{6}$/.test(otp)) { setForgotError('Please enter a valid 6-digit OTP'); return; }

    setForgotBusy(true);
    try {
      const cleanAadhaar = forgotAadhaar.replace(/\D/g, '');
      const res = await axiosInstance.post('/auth/forgot-password/verify-otp', { aadhaarNumber: cleanAadhaar, otp, requestId });
      if (res.data.success) {
        setForgotSuccess('OTP verified. Please set your new password.');
        setStep(3);
      } else {
        setForgotError(res.data.message || 'Invalid OTP.');
        setOtp('');
      }
    } catch (err) {
      setForgotError(err.response?.data?.message || 'Invalid OTP. Please try again.');
      setOtp('');
    } finally {
      setForgotBusy(false);
    }
  };

  const resetPassword = async (e) => {
    e?.preventDefault();
    setForgotError(''); setForgotSuccess('');
    if (newPassword.length < 6) { setForgotError('Password must be at least 6 characters'); return; }
    if (newPassword !== confirmPassword) { setForgotError('Passwords do not match'); return; }

    setForgotBusy(true);
    try {
      const cleanAadhaar = forgotAadhaar.replace(/\D/g, '');
      const res = await axiosInstance.post('/auth/forgot-password/reset', { aadhaarNumber: cleanAadhaar, otp, newPassword, requestId });
      if (res.data.success) {
        setForgotSuccess('Password reset successfully! You can now login.');
        setTimeout(() => { setForgotOpen(false); resetForgot(); }, 1800);
      } else {
        setForgotError(res.data.message || 'Failed to reset password.');
      }
    } catch (err) {
      setForgotError(err.response?.data?.message || 'Failed to reset password. Please try again.');
    } finally {
      setForgotBusy(false);
    }
  };

  return (
    <div className="mobile-app" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', padding: 20 }}>
      <div style={{ width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <img src="/LOGO.png" alt="Give Laurels Foundation" style={{ height: 64, marginBottom: 12 }} />
          <p className="mobile-text-screen-title">Student Login</p>
          <p className="mobile-text-caption">Enter your credentials to access your account</p>
        </div>

        <form onSubmit={handleLogin}>
          <MobileInput
            label="Aadhaar Number"
            inputMode="numeric"
            placeholder="12-digit Aadhaar number"
            maxLength={12}
            value={aadhaar}
            onChange={(e) => setAadhaar(e.target.value.replace(/\D/g, '').slice(0, 12))}
          />
          <MobileInput
            label="Password"
            type="password"
            placeholder="Your Date of Birth (DD/MM/YYYY) or custom password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div style={{ textAlign: 'right', marginBottom: 16 }}>
            <button type="button" onClick={() => { setForgotOpen(true); resetForgot(); }} className="mobile-text-caption" style={{ background: 'none', border: 'none', color: 'var(--mobile-primary)', fontWeight: 600, textDecoration: 'underline' }}>
              Forgot Password?
            </button>
          </div>
          {error && <p className="mobile-text-error" style={{ marginBottom: 16 }}>{error}</p>}
          <MobileButton type="submit" loading={loading}>Login</MobileButton>
        </form>

        <p className="mobile-text-caption" style={{ textAlign: 'center', marginTop: 20 }}>
          Don't have an account? <Link to="/signup" style={{ color: 'var(--mobile-primary)', fontWeight: 600 }}>Sign Up</Link>
        </p>
      </div>

      <MobileModal open={forgotOpen} onClose={() => { setForgotOpen(false); resetForgot(); }} title="Forgot Password">
        {forgotSuccess && <p className="mobile-text-success" style={{ marginBottom: 12 }}>{forgotSuccess}</p>}
        {forgotError && <p className="mobile-text-error" style={{ marginBottom: 12 }}>{forgotError}</p>}

        {step === 1 && (
          <form onSubmit={sendForgotOtp}>
            <MobileInput label="Aadhaar Number" inputMode="numeric" maxLength={12} value={forgotAadhaar} onChange={(e) => setForgotAadhaar(e.target.value.replace(/\D/g, '').slice(0, 12))} />
            <MobileInput label="Registered Mobile Number" inputMode="numeric" maxLength={10} value={forgotMobile} onChange={(e) => setForgotMobile(e.target.value.replace(/\D/g, '').slice(0, 10))} />
            <MobileButton type="submit" loading={forgotBusy}>Send OTP</MobileButton>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={verifyForgotOtp}>
            <MobileInput label="OTP" inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} />
            <MobileButton type="submit" loading={forgotBusy}>Verify OTP</MobileButton>
            {devOtpMode && (
              <MobileButton type="button" variant="ghost" onClick={() => { setOtp('000000'); setStep(3); setForgotSuccess('OTP skipped (Development Mode).'); }}>
                Skip Verify OTP (Dev Mode)
              </MobileButton>
            )}
          </form>
        )}

        {step === 3 && (
          <form onSubmit={resetPassword}>
            <MobileInput label="New Password" type="password" placeholder="Min 6 characters" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            <MobileInput label="Confirm Password" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
            <MobileButton type="submit" loading={forgotBusy}>Reset Password</MobileButton>
          </form>
        )}
        {forgotBusy && step === 0 && <MobileLoader />}
      </MobileModal>
    </div>
  );
}
