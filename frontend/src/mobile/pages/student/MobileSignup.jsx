import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axiosInstance from '../../../services/axiosConfig';
import { parseDob } from '../../../utils/dateUtils';
import { devWarn, devError } from '../../../utils/logger';
import { clearStudentNativeSession } from '../../../utils/nativeSession';
import { MobileInput, MobileButton, MobileConfirmationDialog } from '../../components';
import '../../styles/mobile.css';

// Same endpoints as the desktop SignUpPage.js: /registration/check-by-aadhaar,
// /otp/send, /otp/verify, /registration/bootstrap. Same session keys, same
// age-eligibility rule (8-20 years, mirrors backend assertDob()).
const MIN_AGE = 8;
const MAX_AGE = 20;

function dobError(dobString) {
  if (!dobString) return 'Date of birth is required';
  const date = parseDob(dobString);
  if (!date) return 'Please enter a valid date of birth';
  if (date.getTime() > Date.now()) return 'Date of birth cannot be in the future';
  const age = (Date.now() - date.getTime()) / (365.25 * 24 * 3600 * 1000);
  if (age < MIN_AGE || age > MAX_AGE) return `Student must be aged ${MIN_AGE}-${MAX_AGE} years`;
  return null;
}

export default function MobileSignup() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('');
  const [aadhaar, setAadhaar] = useState('');
  const [mobile, setMobile] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otp, setOtp] = useState('');
  const [requestId, setRequestId] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [timer, setTimer] = useState(0);
  const [alreadyRegistered, setAlreadyRegistered] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (timer > 0) timerRef.current = setInterval(() => setTimer((t) => t - 1), 1000);
    else if (timerRef.current) clearInterval(timerRef.current);
    return () => timerRef.current && clearInterval(timerRef.current);
  }, [timer]);

  const checkExisting = async (aadhaarNumber) => {
    if (aadhaarNumber.length !== 12) return null;
    try {
      const res = await axiosInstance.post('/registration/check-by-aadhaar', { aadhaarNumber, mobile: '' });
      if (res.data.success && res.data.data?.registrationId) return res.data.data;
      return null;
    } catch {
      return null;
    }
  };

  const handleSendOtp = async () => {
    setError('');
    const cleanMobile = mobile.replace(/\D/g, '');
    const cleanAadhaar = aadhaar.replace(/\D/g, '');
    if (cleanMobile.length !== 10) { setError('Please enter a valid 10-digit mobile number'); return; }
    if (cleanAadhaar.length !== 12) { setError('Please enter a valid 12-digit Aadhaar number'); return; }
    const dErr = dobError(dob);
    if (dErr) { setError(dErr); return; }

    const existing = await checkExisting(cleanAadhaar);
    if (existing) { setAlreadyRegistered(existing); return; }

    setSendingOtp(true);
    try {
      const res = await axiosInstance.post('/otp/send', { mobile: cleanMobile, aadhaarNumber: cleanAadhaar });
      if (res.data.success) {
        setOtpSent(true);
        setRequestId(res.data.data);
        setSuccess('OTP sent successfully to your mobile number.');
        setTimer(120);
      } else {
        setError(res.data.message || 'Failed to send OTP.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP. Please try again.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!/^\d{6}$/.test(otp)) { setError('Please enter a valid 6-digit OTP'); return; }
    setError(''); setVerifyingOtp(true);
    try {
      const cleanAadhaar = aadhaar.replace(/\D/g, '');
      const cleanMobile = mobile.replace(/\D/g, '');
      const res = await axiosInstance.post('/otp/verify', { requestId, otp, aadhaarNumber: cleanAadhaar });
      if (res.data.success) {
        setOtpVerified(true);
        setSuccess('Mobile number verified successfully!');

        clearStudentNativeSession();
        sessionStorage.setItem('studentLoggedIn', 'true');
        sessionStorage.setItem('studentName', fullName || 'Student');
        sessionStorage.setItem('studentMobile', cleanMobile);
        sessionStorage.setItem('aadhaarNumber', cleanAadhaar);
        if (dob) sessionStorage.setItem('studentDob', dob);

        try {
          const boot = await axiosInstance.post('/registration/bootstrap', {
            aadhaarNumber: cleanAadhaar, mobile: cleanMobile, fullName, dob,
          });
          if (boot.data.success && boot.data.data?.registrationId) {
            sessionStorage.setItem('registrationId', boot.data.data.registrationId);
          }
        } catch (bootErr) {
          devWarn('Bootstrap failed (registration form will create it):', bootErr.response?.data?.message);
        }

        setTimeout(() => navigate('/student/dashboard'), 800);
      } else {
        setError(res.data.message || 'Invalid OTP.');
        setOtp('');
      }
    } catch (err) {
      devError('Verify OTP error:', err);
      setError(err.response?.data?.message || 'Invalid OTP. Please try again.');
      setOtp('');
    } finally {
      setVerifyingOtp(false);
    }
  };

  return (
    <div className="mobile-app" style={{ minHeight: '100vh', padding: 20 }}>
      <div style={{ textAlign: 'center', margin: '20px 0 28px' }}>
        <img src="/LOGO.png" alt="Give Laurels Foundation" style={{ height: 64, marginBottom: 12 }} />
        <p className="mobile-text-screen-title">Create Account</p>
        <p className="mobile-text-caption">Register for the GTST+ Scholarship Exam</p>
      </div>

      {success && <p className="mobile-text-success" style={{ marginBottom: 16 }}>{success}</p>}
      {error && <p className="mobile-text-error" style={{ marginBottom: 16 }}>{error}</p>}

      <MobileInput label="Full Name" placeholder="As per Aadhaar" value={fullName} onChange={(e) => setFullName(e.target.value)} />
      <MobileInput label="Date of Birth (DD/MM/YYYY)" placeholder="DD/MM/YYYY" maxLength={10} value={dob}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, '').slice(0, 8);
          let out = digits;
          if (digits.length > 4) out = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
          else if (digits.length > 2) out = `${digits.slice(0, 2)}/${digits.slice(2)}`;
          setDob(out);
        }} />
      <MobileInput label="Aadhaar Number" inputMode="numeric" maxLength={12} value={aadhaar} onChange={(e) => setAadhaar(e.target.value.replace(/\D/g, '').slice(0, 12))} />

      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
        <div style={{ flex: 1 }}>
          <MobileInput label="Mobile Number" inputMode="numeric" maxLength={10} disabled={otpVerified} value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))} />
        </div>
        <MobileButton
          variant={otpVerified ? 'secondary' : 'primary'}
          disabled={otpVerified || sendingOtp || (otpSent && timer > 0)}
          loading={sendingOtp}
          onClick={handleSendOtp}
          style={{ width: 'auto', marginBottom: 16, minWidth: 110 }}
        >
          {otpVerified ? '✓ Verified' : otpSent ? (timer > 0 ? `${Math.floor(timer / 60)}:${(timer % 60).toString().padStart(2, '0')}` : 'Resend') : 'Send OTP'}
        </MobileButton>
      </div>

      {otpSent && !otpVerified && (
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
          <div style={{ flex: 1 }}>
            <MobileInput label="Enter OTP" inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} />
          </div>
          <MobileButton loading={verifyingOtp} disabled={otp.length !== 6} onClick={handleVerifyOtp} style={{ width: 'auto', marginBottom: 16, minWidth: 110 }}>
            Verify
          </MobileButton>
        </div>
      )}

      <p className="mobile-text-caption" style={{ textAlign: 'center', marginTop: 12 }}>
        Already have an account? <Link to="/login" style={{ color: 'var(--mobile-primary)', fontWeight: 600 }}>Login</Link>
      </p>
      <p className="mobile-text-caption" style={{ textAlign: 'center', marginTop: 4 }}>
        Your Date of Birth will be used as your default password.
      </p>

      <MobileConfirmationDialog
        open={Boolean(alreadyRegistered)}
        title="Already Registered"
        message={`This Aadhaar number is already registered${alreadyRegistered?.fullName ? ` as ${alreadyRegistered.fullName}` : ''}. Please login instead.`}
        confirmLabel="Go to Login"
        cancelLabel="Cancel"
        onConfirm={() => { sessionStorage.setItem('aadhaarNumber', aadhaar.replace(/\D/g, '')); navigate('/login'); }}
        onCancel={() => setAlreadyRegistered(null)}
      />
    </div>
  );
}
