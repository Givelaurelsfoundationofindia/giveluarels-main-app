// src/pages/LoginPage.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axiosInstance from '../services/axiosConfig';
import { supabaseStudentLogin } from '../services/supabaseAuth';
import { devLog, devWarn, devError } from '../utils/logger';

const LoginPage = () => {
  const navigate = useNavigate();
  const [aadharNumber, setAadharNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotAadhaar, setForgotAadhaar] = useState('');
  const [forgotMobile, setForgotMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState(1);
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isOtpVerified, setIsOtpVerified] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [timer, setTimer] = useState(0);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSkippingOTP, setIsSkippingOTP] = useState(false);
  const [otpReferenceId, setOtpReferenceId] = useState('');
  const [isResending, setIsResending] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  // The backend only honors the "000000" bypass OTP when no real SMS
  // provider is configured (see backend/src/services/otpService.js) - it
  // says so right in the send-otp response message ("OTP sent (DEV mode...")
  // when that's the case. Showing the "Skip Verify OTP (Dev Mode)" button
  // unconditionally meant it always failed with "Incorrect OTP" wherever
  // real SMS *is* configured (i.e. anywhere real students use this). Only
  // offer the skip option when the server has actually told us dev mode is
  // active for this OTP request.
  const [isDevOtpMode, setIsDevOtpMode] = useState(false);
  
  const timerRef = useRef(null);

  useEffect(() => {
    if (sessionStorage.getItem('studentLoggedIn') === 'true') {
      navigate('/student/dashboard');
    }
  }, [navigate]);

  useEffect(() => {
    if (timer > 0) {
      timerRef.current = setInterval(() => {
        setTimer(prev => prev - 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [timer]);

  const resetForgotState = () => {
    setForgotAadhaar('');
    setForgotMobile('');
    setOtp('');
    setNewPassword('');
    setConfirmPassword('');
    setStep(1);
    setIsOtpSent(false);
    setIsOtpVerified(false);
    setForgotError('');
    setForgotSuccess('');
    setTimer(0);
    setIsSkippingOTP(false);
    setOtpReferenceId('');
    setIsResending(false);
    setResetSuccess(false);
    setIsDevOtpMode(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!aadharNumber || !password) {
      setError('Please fill in all fields');
      return;
    }
    
    const cleanAadhar = aadharNumber.replace(/\D/g, '');
    if (cleanAadhar.length !== 12 || !/^\d{12}$/.test(cleanAadhar)) {
      setError('Please enter a valid 12-digit Aadhaar number');
      return;
    }
    
    setIsLoading(true);
    
    try {
      // Direct browser-to-Supabase authentication via RPC
      const response = await supabaseStudentLogin(cleanAadhar, password);
      
      if (response.success) {
        const data = response.data;
        
        sessionStorage.setItem('studentLoggedIn', 'true');
        sessionStorage.setItem('studentName', data.fullName || 'Student');
        sessionStorage.setItem('hallTicketNumber', data.hallTicketNumber || '');
        sessionStorage.setItem('studentClass', data.classLevel || '');
        sessionStorage.setItem('aadhaarNumber', cleanAadhar);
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

        if (data.token) {
          sessionStorage.setItem('authToken', data.token);
          axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
        }
        
        sessionStorage.removeItem('examAlertDismissed');
        navigate('/student/dashboard');
      } else {
        setError(response.message || 'Invalid credentials. Please try again.');
      }
    } catch (error) {
      devError('Login error:', error);
      setError(error.message || 'Login failed. Please check your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendOTP = async (e) => {
    if (e) e.preventDefault();
    
    setForgotError('');
    setForgotSuccess('');
    setIsResending(false);
    
    const cleanAadhaar = forgotAadhaar.replace(/\D/g, '');
    if (cleanAadhaar.length !== 12) {
      setForgotError('Please enter a valid 12-digit Aadhaar number');
      return;
    }
    
    const cleanMobile = forgotMobile.replace(/\D/g, '');
    if (cleanMobile.length !== 10) {
      setForgotError('Please enter a valid 10-digit mobile number');
      return;
    }
    
    setIsVerifying(true);
    
    try {
      const response = await axiosInstance.post('/auth/forgot-password/send-otp', {
        aadhaarNumber: cleanAadhaar,
        mobile: cleanMobile
      });
      
      devLog('Send OTP Response:', response.data);
      
      if (response.data.success) {
        setIsOtpSent(true);
        setTimer(120);
        setStep(2);
        const refId = response.data.data?.referenceId || response.data.data?.requestId || '';
        setOtpReferenceId(refId);
        // The server's own message tells us whether this OTP request is
        // running in DEV mode (no real SMS provider configured) - only then
        // is the "000000" skip code actually going to be accepted.
        const serverMessage = response.data.message || 'OTP sent successfully to your registered mobile number!';
        setIsDevOtpMode(serverMessage.includes('DEV mode'));
        setForgotSuccess(serverMessage);
        setForgotError('');

        setTimeout(() => {
          const otpInput = document.getElementById('forgotOtpInput');
          if (otpInput) otpInput.focus();
        }, 500);
      } else {
        setForgotError(response.data.message || 'Failed to send OTP. Please try again.');
      }
    } catch (error) {
      devError('Send OTP error:', error);
      if (error.response) {
        setForgotError(error.response.data?.message || `Failed to send OTP (${error.response.status})`);
      } else if (error.request) {
        setForgotError('Network error. Please check your internet connection.');
      } else {
        setForgotError('Failed to send OTP. Please try again.');
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendOTP = async () => {
    if (timer > 0) {
      setForgotError('Please wait for the timer to expire before resending.');
      return;
    }
    
    setForgotError('');
    setForgotSuccess('');
    setIsResending(true);
    
    const cleanAadhaar = forgotAadhaar.replace(/\D/g, '');
    const cleanMobile = forgotMobile.replace(/\D/g, '');
    
    try {
      const response = await axiosInstance.post('/auth/forgot-password/resend-otp', {
        aadhaarNumber: cleanAadhaar,
        mobile: cleanMobile
      });
      
      if (response.data.success) {
        const refId = response.data.data?.referenceId || response.data.data?.requestId || '';
        setOtpReferenceId(refId);
        setTimer(120);
        const serverMessage = response.data.message || 'OTP resent successfully!';
        setIsDevOtpMode(serverMessage.includes('DEV mode'));
        setForgotSuccess(serverMessage);
        setForgotError('');
        setOtp('');
        
        setTimeout(() => {
          const otpInput = document.getElementById('forgotOtpInput');
          if (otpInput) otpInput.focus();
        }, 500);
      } else {
        setForgotError(response.data.message || 'Failed to resend OTP. Please try again.');
      }
    } catch (error) {
      devError('Resend OTP error:', error);
      setForgotError(error.response?.data?.message || 'Failed to resend OTP. Please try again.');
    } finally {
      setIsResending(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    if (e) e.preventDefault();
    
    setForgotError('');
    setForgotSuccess('');
    
    if (otp.length !== 6 || !/^\d{6}$/.test(otp)) {
      setForgotError('Please enter a valid 6-digit OTP');
      return;
    }
    
    setIsVerifying(true);
    
    try {
      const cleanAadhaar = forgotAadhaar.replace(/\D/g, '');
      const response = await axiosInstance.post('/auth/forgot-password/verify-otp', {
        aadhaarNumber: cleanAadhaar,
        otp: otp,
        requestId: otpReferenceId
      });
      
      devLog('Verify OTP Response:', response.data);
      
      if (response.data.success) {
        setIsOtpVerified(true);
        setStep(3);
        setForgotSuccess('OTP verified successfully! Please set your new password.');
        setForgotError('');
      } else {
        setForgotError(response.data.message || 'Invalid OTP. Please try again.');
        setOtp('');
        
        setTimeout(() => {
          const otpInput = document.getElementById('forgotOtpInput');
          if (otpInput) otpInput.focus();
        }, 300);
      }
    } catch (error) {
      devError('Verify OTP error:', error);
      if (error.response) {
        setForgotError(error.response.data?.message || 'Invalid OTP. Please try again.');
      } else {
        setForgotError('Failed to verify OTP. Please try again.');
      }
      setOtp('');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotSuccess('');
    
    if (newPassword.length < 6) {
      setForgotError('Password must be at least 6 characters long');
      return;
    }
    
    if (newPassword !== confirmPassword) {
      setForgotError('Passwords do not match');
      return;
    }
    
    setIsVerifying(true);
    
    try {
      const cleanAadhaar = forgotAadhaar.replace(/\D/g, '');
      
      devLog('Resetting password with:', {
        aadhaarNumber: cleanAadhaar,
        otp: isSkippingOTP ? '000000' : otp,
        requestId: otpReferenceId
      });
      
      const response = await axiosInstance.post('/auth/forgot-password/reset', {
        aadhaarNumber: cleanAadhaar,
        otp: isSkippingOTP ? '000000' : otp,
        newPassword: newPassword,
        requestId: otpReferenceId
      });
      
      devLog('Reset Password Response:', response.data);
      
      if (response.data.success) {
        setResetSuccess(true);
        setForgotSuccess('Password reset successfully! You can now login with your new password.');
        setForgotError('');
        
        setOtp('');
        setNewPassword('');
        setConfirmPassword('');
        
        setTimeout(() => {
          setShowForgotPassword(false);
          resetForgotState();
          setError('Password reset successfully! Please login with your new password.');
        }, 2500);
      } else {
        setForgotError(response.data.message || 'Failed to reset password. Please try again.');
      }
    } catch (error) {
      devError('Reset password error:', error);
      if (error.response) {
        setForgotError(error.response.data?.message || 'Failed to reset password. Please try again.');
      } else if (error.request) {
        setForgotError('No response from server. Please check your connection.');
      } else {
        setForgotError('Failed to reset password. Please try again.');
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSkipOTP = () => {
    setIsSkippingOTP(true);
    setIsOtpVerified(true);
    setStep(3);
    setForgotSuccess('OTP verification skipped (Development Mode). Please set your new password.');
    setForgotError('');
  };

  const handleOtpKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleVerifyOTP(e);
    }
  };

  return (
    <>
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #E8E6FF 0%, #F3F1FF 35%, #FFF8F5 70%, #FFFFFF 100%)',
        padding: '135px 20px 60px 20px',
        boxSizing: 'border-box'
      }}>
        <div style={{
          background: 'white',
          padding: '50px 40px',
          borderRadius: '20px',
          boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
          maxWidth: '420px',
          width: '100%'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '35px' }}>
            <img loading="lazy" 
              src="/images/gtst-logo1.png" 
              alt="GTST+" 
              style={{ height: '80px', marginBottom: '15px' }} 
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = 'https://placehold.co/80x80/1a237e/white?text=GTST+';
              }}
            />
            <h2 style={{ color: '#1a237e', margin: '0', fontSize: '28px', fontWeight: 700 }}>Student Login</h2>
            <p style={{ color: '#666', marginTop: '8px', fontSize: '14px' }}>
              Enter your credentials to access your account
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '25px' }}>
              <label style={{ 
                display: 'block', 
                marginBottom: '8px', 
                fontWeight: 600, 
                color: '#333',
                fontSize: '14px'
              }}>
                Aadhaar Number <span style={{ color: '#d32f2f' }}>*</span>
              </label>
              <input
                type="text"
                value={aadharNumber}
                onChange={(e) => setAadharNumber(e.target.value.replace(/\D/g, '').slice(0, 12))}
                placeholder="Enter your 12-digit Aadhaar number"
                maxLength="12"
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  border: '2px solid #e0e0e0',
                  borderRadius: '10px',
                  fontSize: '16px',
                  transition: 'border-color 0.3s ease',
                  outline: 'none'
                }}
                onFocus={(e) => e.target.style.borderColor = '#0a6b6e'}
                onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ 
                display: 'block', 
                marginBottom: '8px', 
                fontWeight: 600, 
                color: '#333',
                fontSize: '14px'
              }}>
                Password <span style={{ color: '#d32f2f' }}>*</span>
                <span style={{ color: '#999', fontWeight: 'normal', fontSize: '12px', marginLeft: '4px' }}>(Your custom password)</span>
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    border: '2px solid #e0e0e0',
                    borderRadius: '10px',
                    fontSize: '16px',
                    transition: 'border-color 0.3s ease',
                    outline: 'none',
                    paddingRight: '45px'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#0a6b6e'}
                  onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '18px',
                    color: '#666',
                    padding: '4px'
                  }}
                >
                  {showPassword ? '🙈' : '👁️'}
                </button>
              </div>
              <small style={{ color: '#999', fontSize: '12px' }}>
                Your Date of Birth (DD/MM/YYYY) is your default password
              </small>
            </div>

            <div style={{ textAlign: 'right', marginBottom: '20px' }}>
              <button
                type="button"
                onClick={() => {
                  setShowForgotPassword(true);
                  resetForgotState();
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#0a6b6e',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  textDecoration: 'underline',
                  padding: '4px 0'
                }}
              >
                Forgot Password?
              </button>
            </div>

            {error && (
              <div style={{
                color: '#d32f2f',
                fontSize: '14px',
                marginBottom: '20px',
                padding: '10px',
                background: '#ffebee',
                borderRadius: '8px',
                border: '1px solid #ffcdd2'
              }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              style={{
                width: '100%',
                padding: '14px',
                background: isLoading ? '#666' : 'linear-gradient(135deg, #0a6b6e, #0a4b4e)',
                color: 'white',
                border: 'none',
                borderRadius: '10px',
                fontSize: '18px',
                fontWeight: 600,
                cursor: isLoading ? 'not-allowed' : 'pointer',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease'
              }}
              onMouseEnter={(e) => {
                if (!isLoading) {
                  e.target.style.transform = 'translateY(-2px)';
                  e.target.style.boxShadow = '0 8px 25px rgba(10,107,110,0.3)';
                }
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = 'none';
              }}
            >
              {isLoading ? (
                <span>Logging in...</span>
              ) : (
                <span>Login</span>
              )}
            </button>
          </form>

          <div style={{ textAlign: 'center', marginTop: '20px' }}>
            <p style={{ color: '#666', fontSize: '14px' }}>
              Don't have an account?{' '}
              <Link to="/signup" style={{ color: '#0a6b6e', fontWeight: 600, textDecoration: 'none' }}>
                Sign Up
              </Link>
            </p>
            <p style={{ color: '#999', fontSize: '12px', marginTop: '8px' }}>
              Login with your Aadhaar number and password
            </p>
          </div>
        </div>
      </div>

      {showForgotPassword && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          backdropFilter: 'blur(4px)'
        }} onClick={() => {
          setShowForgotPassword(false);
          resetForgotState();
        }}>
          <div style={{
            background: 'white',
            padding: '40px',
            borderRadius: '20px',
            maxWidth: '450px',
            width: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
            position: 'relative'
          }} onClick={(e) => e.stopPropagation()}>
            
            <button
              onClick={() => {
                setShowForgotPassword(false);
                resetForgotState();
              }}
              style={{
                position: 'absolute',
                top: '15px',
                right: '20px',
                background: 'none',
                border: 'none',
                fontSize: '24px',
                cursor: 'pointer',
                color: '#999',
                transition: 'color 0.3s ease',
                zIndex: 10
              }}
              onMouseEnter={(e) => e.target.style.color = '#333'}
              onMouseLeave={(e) => e.target.style.color = '#999'}
            >
              ✕
            </button>

            <div style={{ textAlign: 'center', marginBottom: '25px' }}>
              <h2 style={{ color: '#1a237e', margin: '0', fontSize: '24px' }}>
                Forgot Password
              </h2>
              <p style={{ color: '#666', fontSize: '14px', marginTop: '8px' }}>
                {step === 1 && 'Enter your details to receive OTP'}
                {step === 2 && 'Enter the OTP sent to your mobile'}
                {step === 3 && 'Set your new password'}
              </p>
              <div style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '10px',
                marginTop: '15px'
              }}>
                <div style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '50%',
                  background: step >= 1 ? '#0a6b6e' : '#e0e0e0',
                  color: step >= 1 ? 'white' : '#999',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '12px',
                  fontWeight: 'bold'
                }}>1</div>
                <div style={{
                  width: '40px',
                  height: '2px',
                  background: step >= 2 ? '#0a6b6e' : '#e0e0e0'
                }}></div>
                <div style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '50%',
                  background: step >= 2 ? '#0a6b6e' : '#e0e0e0',
                  color: step >= 2 ? 'white' : '#999',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '12px',
                  fontWeight: 'bold'
                }}>2</div>
                <div style={{
                  width: '40px',
                  height: '2px',
                  background: step >= 3 ? '#0a6b6e' : '#e0e0e0'
                }}></div>
                <div style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '50%',
                  background: step >= 3 ? '#0a6b6e' : '#e0e0e0',
                  color: step >= 3 ? 'white' : '#999',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '12px',
                  fontWeight: 'bold'
                }}>3</div>
              </div>
            </div>

            {forgotSuccess && (
              <div style={{
                color: step === 3 && isSkippingOTP ? '#92400e' : '#2e7d32',
                fontSize: '14px',
                marginBottom: '20px',
                padding: '12px',
                background: step === 3 && isSkippingOTP ? '#fef3c7' : '#e8f5e9',
                borderRadius: '8px',
                border: `1px solid ${step === 3 && isSkippingOTP ? '#fcd34d' : '#a5d6a7'}`,
                textAlign: 'center'
              }}>
                {forgotSuccess}
              </div>
            )}

            {forgotError && (
              <div style={{
                color: '#d32f2f',
                fontSize: '14px',
                marginBottom: '20px',
                padding: '12px',
                background: '#ffebee',
                borderRadius: '8px',
                border: '1px solid #ffcdd2'
              }}>
                {forgotError}
              </div>
            )}

            {step === 1 && (
              <form onSubmit={handleSendOTP}>
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ 
                    display: 'block', 
                    marginBottom: '8px', 
                    fontWeight: 600, 
                    color: '#333',
                    fontSize: '14px'
                  }}>
                    Aadhaar Number <span style={{ color: '#d32f2f' }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={forgotAadhaar}
                    onChange={(e) => setForgotAadhaar(e.target.value.replace(/\D/g, '').slice(0, 12))}
                    placeholder="Enter 12-digit Aadhaar number"
                    maxLength="12"
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '2px solid #e0e0e0',
                      borderRadius: '10px',
                      fontSize: '16px',
                      transition: 'border-color 0.3s ease',
                      outline: 'none'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#0a6b6e'}
                    onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                    required
                  />
                </div>

                <div style={{ marginBottom: '25px' }}>
                  <label style={{ 
                    display: 'block', 
                    marginBottom: '8px', 
                    fontWeight: 600, 
                    color: '#333',
                    fontSize: '14px'
                  }}>
                    Registered Mobile Number <span style={{ color: '#d32f2f' }}>*</span>
                  </label>
                  <input
                    type="tel"
                    value={forgotMobile}
                    onChange={(e) => setForgotMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="Enter 10-digit mobile number"
                    maxLength="10"
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '2px solid #e0e0e0',
                      borderRadius: '10px',
                      fontSize: '16px',
                      transition: 'border-color 0.3s ease',
                      outline: 'none'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#0a6b6e'}
                    onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                    required
                  />
                  <small style={{ color: '#999', fontSize: '12px' }}>
                    OTP will be sent to this mobile number
                  </small>
                </div>

                <button
                  type="submit"
                  disabled={isVerifying}
                  style={{
                    width: '100%',
                    padding: '14px',
                    background: isVerifying ? '#666' : 'linear-gradient(135deg, #0a6b6e, #0a4b4e)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: '16px',
                    fontWeight: 600,
                    cursor: isVerifying ? 'not-allowed' : 'pointer',
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                  }}
                >
                  {isVerifying ? 'Sending...' : 'Send OTP'}
                </button>
              </form>
            )}

            {step === 2 && (
              <form onSubmit={handleVerifyOTP}>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ 
                    display: 'block', 
                    marginBottom: '8px', 
                    fontWeight: 600, 
                    color: '#333',
                    fontSize: '14px'
                  }}>
                    OTP <span style={{ color: '#d32f2f' }}>*</span>
                  </label>
                  <input
                    id="forgotOtpInput"
                    type="text"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    onKeyPress={handleOtpKeyPress}
                    placeholder="Enter 6-digit OTP"
                    maxLength="6"
                    autoFocus
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '2px solid #e0e0e0',
                      borderRadius: '10px',
                      fontSize: '16px',
                      transition: 'border-color 0.3s ease',
                      outline: 'none',
                      letterSpacing: '4px',
                      fontWeight: '600'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#0a6b6e'}
                    onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                    required
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                    <small style={{ color: '#999', fontSize: '12px' }}>
                      Enter the OTP sent to your mobile
                    </small>
                    {timer > 0 ? (
                      <small style={{ color: '#0a6b6e', fontSize: '12px', fontWeight: 600 }}>
                        {Math.floor(timer / 60)}:{(timer % 60).toString().padStart(2, '0')}
                      </small>
                    ) : (
                      <button
                        type="button"
                        onClick={handleResendOTP}
                        disabled={isResending}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: isResending ? '#999' : '#0a6b6e',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: isResending ? 'not-allowed' : 'pointer',
                          textDecoration: 'underline'
                        }}
                      >
                        {isResending ? 'Sending...' : 'Resend OTP'}
                      </button>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isVerifying}
                  style={{
                    width: '100%',
                    padding: '14px',
                    background: isVerifying ? '#666' : 'linear-gradient(135deg, #0a6b6e, #0a4b4e)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: '16px',
                    fontWeight: 600,
                    cursor: isVerifying ? 'not-allowed' : 'pointer',
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                  }}
                >
                  {isVerifying ? 'Verifying...' : 'Verify OTP'}
                </button>

                {isDevOtpMode && (
                  <div style={{ textAlign: 'center', marginTop: '12px' }}>
                    <button
                      type="button"
                      onClick={handleSkipOTP}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#dc2626',
                        fontSize: '13px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        textDecoration: 'underline',
                        padding: '6px 12px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      Skip Verify OTP (Dev Mode)
                    </button>
                  </div>
                )}

                <div style={{ textAlign: 'center', marginTop: '8px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setStep(1);
                      setIsOtpSent(false);
                      setOtp('');
                      setForgotError('');
                      setForgotSuccess('');
                      setIsSkippingOTP(false);
                      setTimer(0);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#999',
                      fontSize: '14px',
                      cursor: 'pointer',
                      textDecoration: 'underline'
                    }}
                  >
                    Back
                  </button>
                </div>
              </form>
            )}

            {step === 3 && (
              <form onSubmit={handleResetPassword}>
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ 
                    display: 'block', 
                    marginBottom: '8px', 
                    fontWeight: 600, 
                    color: '#333',
                    fontSize: '14px'
                  }}>
                    New Password <span style={{ color: '#d32f2f' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password (min 6 characters)"
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        border: '2px solid #e0e0e0',
                        borderRadius: '10px',
                        fontSize: '16px',
                        transition: 'border-color 0.3s ease',
                        outline: 'none',
                        paddingRight: '45px'
                      }}
                      onFocus={(e) => e.target.style.borderColor = '#0a6b6e'}
                      onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      style={{
                        position: 'absolute',
                        right: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '18px',
                        color: '#666',
                        padding: '4px'
                      }}
                    >
                      {showNewPassword ? '🙈' : '👁️'}
                    </button>
                  </div>
                  <small style={{ color: '#999', fontSize: '12px' }}>
                    Password must be at least 6 characters long
                  </small>
                </div>

                <div style={{ marginBottom: '25px' }}>
                  <label style={{ 
                    display: 'block', 
                    marginBottom: '8px', 
                    fontWeight: 600, 
                    color: '#333',
                    fontSize: '14px'
                  }}>
                    Confirm Password <span style={{ color: '#d32f2f' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        border: '2px solid #e0e0e0',
                        borderRadius: '10px',
                        fontSize: '16px',
                        transition: 'border-color 0.3s ease',
                        outline: 'none',
                        paddingRight: '45px'
                      }}
                      onFocus={(e) => e.target.style.borderColor = '#0a6b6e'}
                      onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      style={{
                        position: 'absolute',
                        right: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '18px',
                        color: '#666',
                        padding: '4px'
                      }}
                    >
                      {showConfirmPassword ? '🙈' : '👁️'}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isVerifying}
                  style={{
                    width: '100%',
                    padding: '14px',
                    background: isVerifying ? '#666' : 'linear-gradient(135deg, #0a6b6e, #0a4b4e)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: '16px',
                    fontWeight: 600,
                    cursor: isVerifying ? 'not-allowed' : 'pointer',
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                  }}
                >
                  {isVerifying ? 'Resetting...' : 'Reset Password'}
                </button>

                {isSkippingOTP && (
                  <div style={{ 
                    textAlign: 'center', 
                    marginTop: '12px',
                    padding: '8px 12px',
                    background: '#fef3c7',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#92400e',
                    border: '1px solid #fcd34d'
                  }}>
                    OTP verification skipped (Development Mode)
                  </div>
                )}

                <div style={{ textAlign: 'center', marginTop: '10px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setStep(2);
                      setIsOtpVerified(false);
                      setIsSkippingOTP(false);
                      setNewPassword('');
                      setConfirmPassword('');
                      setForgotError('');
                      setForgotSuccess('');
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#999',
                      fontSize: '14px',
                      cursor: 'pointer',
                      textDecoration: 'underline'
                    }}
                  >
                    Back
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        .forgot-modal {
          animation: fadeIn 0.3s ease;
        }
        
        .forgot-modal-content {
          animation: slideUp 0.3s ease;
        }
        
        @media (max-width: 480px) {
          .login-container {
            padding: 30px 20px !important;
          }
          .login-title {
            font-size: 24px !important;
          }
          .forgot-modal-content {
            padding: 30px 20px !important;
            margin: 10px !important;
          }
        }
      `}</style>
    </>
  );
};

export default LoginPage;