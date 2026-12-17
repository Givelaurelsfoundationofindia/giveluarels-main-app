// src/pages/SignUpPage.jsx - COMPLETE FIXED with DOB text input
import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axiosInstance from '../services/axiosConfig';
import { devLog, devWarn, devError } from '../utils/logger';
import { parseDob } from '../utils/dateUtils';

// Mirrors backend/src/utils/validate.js assertDob() exactly - the backend
// rejects registration at the save-step call with this same age window, but
// previously that only surfaced deep into the registration form. Checking it
// here means the student finds out right at Sign Up instead.
const MIN_AGE_YEARS = 8;
const MAX_AGE_YEARS = 20;

function getDobEligibilityError(dobString) {
  if (!dobString || dobString.length !== 10) {
    return 'Please enter your complete date of birth (DD/MM/YYYY)';
  }
  const dobDate = parseDob(dobString);
  if (!dobDate) {
    return 'Please enter a valid date of birth';
  }
  if (dobDate.getTime() > Date.now()) {
    return 'Date of birth cannot be in the future';
  }
  const ageYears = (Date.now() - dobDate.getTime()) / (365.25 * 24 * 3600 * 1000);
  if (ageYears < MIN_AGE_YEARS || ageYears > MAX_AGE_YEARS) {
    return `Date of birth must correspond to a student aged ${MIN_AGE_YEARS}–${MAX_AGE_YEARS} years`;
  }
  return null;
}

const SignUpPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: '',
    dateOfBirth: '',
    aadhaarNumber: '',
    mobileNumber: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // OTP States
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isOtpVerified, setIsOtpVerified] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpReferenceId, setOtpReferenceId] = useState('');
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [timer, setTimer] = useState(0);
  const [canResend, setCanResend] = useState(false);
  const timerRef = useRef(null);

  // Already Registered Modal states
  const [showAlreadyRegisteredModal, setShowAlreadyRegisteredModal] = useState(false);
  const [existingRegistrationData, setExistingRegistrationData] = useState(null);
  const [isCheckingAadhaar, setIsCheckingAadhaar] = useState(false);
  const [aadhaarCheckDone, setAadhaarCheckDone] = useState(false);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  // Timer countdown
  useEffect(() => {
    if (timer > 0) {
      timerRef.current = setInterval(() => {
        setTimer(prev => prev - 1);
      }, 1000);
    } else if (timer === 0) {
      setCanResend(true);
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

  // ============================================
  // FORMAT DATE OF BIRTH WITH SLASHES
  // ============================================
  const formatDateOfBirth = (value) => {
    // Remove all non-digit characters
    const cleaned = value.replace(/\D/g, '');
    
    // Format as DD/MM/YYYY
    let formatted = '';
    if (cleaned.length <= 2) {
      formatted = cleaned;
    } else if (cleaned.length <= 4) {
      formatted = cleaned.slice(0, 2) + '/' + cleaned.slice(2);
    } else if (cleaned.length <= 8) {
      formatted = cleaned.slice(0, 2) + '/' + cleaned.slice(2, 4) + '/' + cleaned.slice(4, 8);
    } else {
      formatted = cleaned.slice(0, 2) + '/' + cleaned.slice(2, 4) + '/' + cleaned.slice(4, 8);
    }
    
    return formatted;
  };

  // ============================================
  // CHECK IF AADHAAR IS ALREADY REGISTERED - FIXED
  // ============================================
  const checkAadhaarRegistration = async (aadhaarNumber) => {
    if (!aadhaarNumber || aadhaarNumber.length !== 12) {
      return null;
    }

    setIsCheckingAadhaar(true);
    
    try {
      // ✅ FIXED: Removed /api from URL
      const response = await axiosInstance.post('/registration/check-by-aadhaar', {
        aadhaarNumber: aadhaarNumber,
        mobile: ''
      });

      devLog('🔍 Aadhaar check response:', response.data);

      if (response.data.success && response.data.data) {
        const existingData = response.data.data;
        
        if (existingData.registrationId) {
          return { 
            exists: true, 
            data: existingData
          };
        }
      }
      
      return { exists: false, data: null };
      
    } catch (error) {
      devError('❌ Error checking Aadhaar:', error);
      if (error.response?.status === 404) {
        return { exists: false, data: null };
      }
      return { exists: false, data: null, error: true };
    } finally {
      setIsCheckingAadhaar(false);
    }
  };

  // ============================================
  // HANDLE AADHAAR BLUR - CHECK REGISTRATION
  // ============================================
  const handleAadhaarBlur = async () => {
    const aadhaar = formData.aadhaarNumber;
    
    if (!aadhaar || aadhaar.length !== 12) {
      setAadhaarCheckDone(false);
      return;
    }

    // Validate format first
    if (!/^\d{12}$/.test(aadhaar) || !/^[2-9]\d{11}$/.test(aadhaar)) {
      setAadhaarCheckDone(false);
      return;
    }

    const result = await checkAadhaarRegistration(aadhaar);
    setAadhaarCheckDone(true);
    
    if (result && result.exists) {
      const existingData = result.data;
      setExistingRegistrationData(existingData);
      
      // Show modal with option to login
      setShowAlreadyRegisteredModal(true);
    }
  };

  // ============================================
  // HANDLE GO TO LOGIN
  // ============================================
  const handleGoToLogin = () => {
    setShowAlreadyRegisteredModal(false);
    sessionStorage.setItem('aadhaarNumber', formData.aadhaarNumber);
    navigate('/login');
  };

  // ============================================
  // HANDLE CONTINUE - This shouldn't happen for signup
  // ============================================
  const handleContinueAnyway = () => {
    setShowAlreadyRegisteredModal(false);
    setError('⚠️ This Aadhaar is already registered. Please login instead.');
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    let formattedValue = value;
    
    if (name === 'aadhaarNumber') {
      formattedValue = value.replace(/\D/g, '').slice(0, 12);
    }
    if (name === 'mobileNumber') {
      formattedValue = value.replace(/\D/g, '').slice(0, 10);
    }
    if (name === 'dateOfBirth') {
      formattedValue = formatDateOfBirth(value);
    }
    
    setFormData(prev => ({ ...prev, [name]: formattedValue }));
    setError('');
    setSuccess('');
    setAadhaarCheckDone(false);
    
    // Reset OTP states when mobile changes
    if (name === 'mobileNumber') {
      setIsOtpSent(false);
      setIsOtpVerified(false);
      setOtp('');
      setOtpReferenceId('');
      setTimer(0);
      setCanResend(false);
    }
    
    // Reset OTP states when aadhaar changes
    if (name === 'aadhaarNumber') {
      setIsOtpSent(false);
      setIsOtpVerified(false);
      setOtp('');
      setOtpReferenceId('');
      setTimer(0);
      setCanResend(false);
    }
  };

  // ============================================
  // SEND OTP - Via MSG91
  // ============================================
  const handleSendOTP = async () => {
    const cleanMobile = formData.mobileNumber.replace(/\D/g, '');
    const cleanAadhaar = formData.aadhaarNumber.replace(/\D/g, '') || '000000000000';
    
    if (cleanMobile.length !== 10) {
      setError('Please enter a valid 10-digit mobile number');
      return;
    }

    if (cleanAadhaar.length !== 12) {
      setError('Please enter a valid 12-digit Aadhaar number');
      return;
    }

    const dobError = getDobEligibilityError(formData.dateOfBirth);
    if (dobError) {
      setError(dobError);
      return;
    }

    // Check if Aadhaar is already registered before sending OTP
    const checkResult = await checkAadhaarRegistration(cleanAadhaar);
    if (checkResult && checkResult.exists) {
      setExistingRegistrationData(checkResult.data);
      setShowAlreadyRegisteredModal(true);
      return;
    }

    setError('');
    setSuccess('');
    setIsSendingOtp(true);

    try {
      // ✅ FIXED: Removed /api from URL
      const response = await axiosInstance.post('/otp/send', {
        mobile: cleanMobile,
        aadhaarNumber: cleanAadhaar
      });

      devLog('📥 Send OTP Response:', response.data);

      if (response.data.success) {
        setIsOtpSent(true);
        setOtpReferenceId(response.data.data);
        setSuccess('✅ OTP sent successfully to your mobile number!');
        setTimer(120);
        setCanResend(false);
        setOtp('');
        setError('');
        
        setTimeout(() => {
          const otpInput = document.getElementById('otpInput');
          if (otpInput) otpInput.focus();
        }, 500);
      } else {
        setError(response.data.message || 'Failed to send OTP. Please try again.');
      }
    } catch (error) {
      devError('❌ Send OTP error:', error);
      if (error.response) {
        setError(error.response.data?.message || `Failed to send OTP (${error.response.status})`);
      } else if (error.request) {
        setError('Network error. Please check your internet connection.');
      } else {
        setError('Failed to send OTP. Please try again.');
      }
    } finally {
      setIsSendingOtp(false);
    }
  };

  // ============================================
  // VERIFY OTP - Via MSG91 - Then Redirect
  // ============================================
  const handleVerifyOTP = async () => {
    if (!otp || otp.length !== 6) {
      setError('Please enter a valid 6-digit OTP');
      return;
    }

    if (!otpReferenceId) {
      setError('Please request a new OTP');
      return;
    }

    setError('');
    setIsVerifyingOtp(true);

    try {
      const cleanAadhaar = formData.aadhaarNumber.replace(/\D/g, '') || '000000000000';
      const cleanMobile = formData.mobileNumber.replace(/\D/g, '');

      const response = await axiosInstance.post('/otp/verify', {
        requestId: otpReferenceId,
        otp: otp,
        aadhaarNumber: cleanAadhaar
      });

      devLog('📥 Verify OTP Response:', response.data);

      if (response.data.success) {
        setIsOtpVerified(true);
        setSuccess('✅ Mobile number verified successfully!');
        setError('');
        setTimer(0);
        
        // Store user session
        sessionStorage.setItem('studentLoggedIn', 'true');
        sessionStorage.setItem('studentName', formData.fullName || 'Student');
        sessionStorage.setItem('studentMobile', cleanMobile);
        sessionStorage.setItem('aadhaarNumber', cleanAadhaar);
        // Carry signup details into the registration form (DD/MM/YYYY DOB)
        if (formData.dateOfBirth) sessionStorage.setItem('studentDob', formData.dateOfBirth);

        // Create the account NOW so the student can log in later with
        // Aadhaar + DOB even before completing the full registration form.
        try {
          const boot = await axiosInstance.post('/registration/bootstrap', {
            aadhaarNumber: cleanAadhaar,
            mobile: cleanMobile,
            fullName: formData.fullName,
            dob: formData.dateOfBirth
          });
          if (boot.data.success && boot.data.data?.registrationId) {
            sessionStorage.setItem('registrationId', boot.data.data.registrationId);
            devLog('✅ Account created:', boot.data.data.registrationId);
          }
        } catch (bootErr) {
          devWarn('Account bootstrap failed (form will create it):', bootErr.response?.data?.message);
          sessionStorage.removeItem('registrationId');
        }
        
        devLog('✅ OTP Verified! Redirecting to dashboard...');
        devLog('📋 Session data:', {
          studentLoggedIn: sessionStorage.getItem('studentLoggedIn'),
          studentName: sessionStorage.getItem('studentName'),
          studentMobile: sessionStorage.getItem('studentMobile'),
          aadhaarNumber: sessionStorage.getItem('aadhaarNumber')
        });
        
        // Redirect to dashboard after 1 second
        setTimeout(() => {
          navigate('/student/dashboard');
        }, 1000);
      } else {
        setError(response.data.message || 'Invalid OTP. Please try again.');
        setOtp('');
        setTimeout(() => {
          document.getElementById('otpInput')?.focus();
        }, 300);
      }
    } catch (error) {
      devError('❌ Verify OTP error:', error);
      if (error.response) {
        devError('Error response:', error.response.data);
        setError(error.response.data?.message || 'Invalid OTP. Please try again.');
      } else {
        setError('Failed to verify OTP. Please try again.');
      }
      setOtp('');
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  // ============================================
  // RESEND OTP
  // ============================================
  const handleResendOTP = async () => {
    if (!canResend) {
      setError('Please wait for the timer to expire before resending.');
      return;
    }
    
    if (!otpReferenceId) {
      setError('Please request a new OTP');
      return;
    }

    // Check if Aadhaar is already registered before resending
    const cleanAadhaar = formData.aadhaarNumber.replace(/\D/g, '');
    const checkResult = await checkAadhaarRegistration(cleanAadhaar);
    if (checkResult && checkResult.exists) {
      setExistingRegistrationData(checkResult.data);
      setShowAlreadyRegisteredModal(true);
      return;
    }

    setError('');
    setSuccess('');
    setIsSendingOtp(true);

    try {
      const response = await axiosInstance.post('/otp/resend', {
        requestId: otpReferenceId
      });

      devLog('📥 Resend OTP Response:', response.data);

      if (response.data.success) {
        if (response.data.data) {
          setOtpReferenceId(response.data.data);
        }
        setSuccess('✅ OTP resent successfully!');
        setTimer(120);
        setCanResend(false);
        setOtp('');
        setError('');
        
        setTimeout(() => {
          document.getElementById('otpInput')?.focus();
        }, 500);
      } else {
        setError(response.data.message || 'Failed to resend OTP. Please try again.');
      }
    } catch (error) {
      devError('❌ Resend OTP error:', error);
      setError(error.response?.data?.message || 'Failed to resend OTP. Please try again.');
    } finally {
      setIsSendingOtp(false);
    }
  };

  // ============================================
  // HANDLE FORM SUBMIT - Just redirect after OTP verification
  // ============================================
  const handleSubmit = async (e) => {
    if (e) {
      e.preventDefault();
    }
    
    // If OTP not verified, don't proceed
    if (!isOtpVerified) {
      setError('Please verify your mobile number first');
      return;
    }
    
    // Check one more time if Aadhaar is already registered
    const cleanAadhaar = formData.aadhaarNumber.replace(/\D/g, '');
    const checkResult = await checkAadhaarRegistration(cleanAadhaar);
    if (checkResult && checkResult.exists) {
      setExistingRegistrationData(checkResult.data);
      setShowAlreadyRegisteredModal(true);
      return;
    }
    
    // Redirect to dashboard
    devLog('✅ Sign Up button clicked - Redirecting to dashboard...');
    navigate('/student/dashboard');
  };

  // Handle Enter key for OTP
  const handleOtpKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleVerifyOTP();
    }
  };

  // Handle Enter key for form
  const handleFormKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (isOtpVerified) {
        handleSubmit(e);
      }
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
          maxWidth: '480px',
          width: '100%'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '35px' }}>
            <img loading="lazy" 
              src="/images/gtst-logo1.png" 
              alt="GTST+" 
              style={{ height: '80px', marginBottom: '15px' }}
              onError={(e) => {
                e.target.onerror = null;
                e.target.style.display = 'none';
              }}
            />
            <h2 style={{ color: '#1a237e', margin: '0', fontSize: '28px', fontWeight: 700 }}>Create Account</h2>
            <p style={{ color: '#666', marginTop: '8px', fontSize: '14px' }}>
              Register for GTST+ Scholarship Exam
            </p>
          </div>

          {success && (
            <div style={{
              color: '#2e7d32',
              fontSize: '14px',
              marginBottom: '20px',
              padding: '12px',
              background: '#e8f5e9',
              borderRadius: '8px',
              border: '1px solid #a5d6a7',
              textAlign: 'center'
            }}>
              ✅ {success}
            </div>
          )}

          {error && (
            <div style={{
              color: '#d32f2f',
              fontSize: '14px',
              marginBottom: '20px',
              padding: '12px',
              background: '#ffebee',
              borderRadius: '8px',
              border: '1px solid #ffcdd2'
            }}>
              ⚠️ {error}
            </div>
          )}

          <form id="signupForm" onSubmit={handleSubmit} onKeyPress={handleFormKeyPress}>
            {/* Full Name */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ 
                display: 'block', 
                marginBottom: '8px', 
                fontWeight: 600, 
                color: '#333',
                fontSize: '14px'
              }}>
                Full Name <span style={{ color: '#d32f2f' }}>*</span>
              </label>
              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                placeholder="Enter your full name"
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
              <small style={{ color: '#999', fontSize: '12px' }}>Enter your full name as per Aadhaar</small>
            </div>

            {/* Date of Birth - Text Input with Slashes */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ 
                display: 'block', 
                marginBottom: '8px', 
                fontWeight: 600, 
                color: '#333',
                fontSize: '14px'
              }}>
                Date of Birth <span style={{ color: '#d32f2f' }}>*</span>
              </label>
              <input
                type="text"
                name="dateOfBirth"
                value={formData.dateOfBirth}
                onChange={handleChange}
                placeholder="DD/MM/YYYY"
                maxLength="10"
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  border: '2px solid #e0e0e0',
                  borderRadius: '10px',
                  fontSize: '16px',
                  transition: 'border-color 0.3s ease',
                  outline: 'none',
                  letterSpacing: '1px'
                }}
                onFocus={(e) => e.target.style.borderColor = '#0a6b6e'}
                onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                required
              />
              <small style={{ color: '#999', fontSize: '12px' }}>
                Format: DD/MM/YYYY (slashes added automatically) • Student must be aged {MIN_AGE_YEARS}–{MAX_AGE_YEARS} years
              </small>
            </div>

            {/* Aadhaar Number */}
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
                name="aadhaarNumber"
                value={formData.aadhaarNumber}
                onChange={handleChange}
                onBlur={(e) => { e.target.style.borderColor = '#e0e0e0'; handleAadhaarBlur(e); }}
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
                required
              />
              <small style={{ color: '#999', fontSize: '12px' }}>12-digit Aadhaar number</small>
            </div>

            {/* Mobile Number with OTP */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ 
                display: 'block', 
                marginBottom: '8px', 
                fontWeight: 600, 
                color: '#333',
                fontSize: '14px'
              }}>
                Mobile Number <span style={{ color: '#d32f2f' }}>*</span>
              </label>
              <div className="mobile-otp-row" style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                <span style={{
                  display: 'flex', alignItems: 'center', padding: '0 14px',
                  background: '#f1f5f9', border: '2px solid #e0e0e0',
                  borderRadius: '10px', fontWeight: 600, color: '#334155', fontSize: '15px'
                }}>🇮🇳 +91</span>
                <input
                  type="tel"
                  name="mobileNumber"
                  value={formData.mobileNumber}
                  onChange={handleChange}
                  placeholder="10-digit mobile number"
                  maxLength="10"
                  disabled={isOtpVerified}
                  style={{
                    flex: '1 1 120px',
                    minWidth: 0,
                    padding: '12px 16px',
                    border: '2px solid #e0e0e0',
                    borderRadius: '10px',
                    fontSize: '16px',
                    transition: 'border-color 0.3s ease',
                    outline: 'none',
                    backgroundColor: isOtpVerified ? '#f5f5f5' : 'white'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#0a6b6e'}
                  onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                  required
                />
                <button
                  type="button"
                  onClick={isOtpVerified ? null : (isOtpSent ? handleResendOTP : handleSendOTP)}
                  disabled={isSendingOtp || isOtpVerified || (isOtpSent && !canResend)}
                  style={{
                    padding: '12px 20px',
                    background: isOtpVerified
                      ? '#4caf50'
                      : (isOtpSent && !canResend)
                        ? '#e0e0e0'
                        : 'linear-gradient(135deg, #0a6b6e, #0a4b4e)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: '14px',
                    fontWeight: 600,
                    cursor: (isOtpVerified || isSendingOtp || (isOtpSent && !canResend)) ? 'not-allowed' : 'pointer',
                    whiteSpace: 'nowrap',
                    flex: '0 0 auto',
                    transition: 'all 0.3s ease'
                  }}
                >
                  {isOtpVerified ? '✅ Verified' : isSendingOtp ? '⏳ Sending...' : isOtpSent ? (canResend ? '🔄 Resend' : `${Math.floor(timer / 60)}:${(timer % 60).toString().padStart(2, '0')}`) : '📤 Send OTP'}
                </button>
              </div>
              <small style={{ color: '#999', fontSize: '12px' }}>
                {isOtpVerified ? '✅ Mobile verified' : 'OTP will be sent to this number via SMS'}
              </small>
            </div>

            {/* OTP Input - Show only when OTP is sent */}
            {isOtpSent && !isOtpVerified && (
              <div style={{ marginBottom: '20px' }}>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '8px', 
                  fontWeight: 600, 
                  color: '#333',
                  fontSize: '14px'
                }}>
                  Enter OTP <span style={{ color: '#d32f2f' }}>*</span>
                </label>
                <div className="mobile-otp-row" style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                  <input
                    id="otpInput"
                    type="text"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    onKeyPress={handleOtpKeyPress}
                    placeholder="Enter 6-digit OTP"
                    maxLength="6"
                    style={{
                      flex: '1 1 120px',
                      minWidth: 0,
                      padding: '12px 16px',
                      border: '2px solid #e0e0e0',
                      borderRadius: '10px',
                      fontSize: '16px',
                      transition: 'border-color 0.3s ease',
                      outline: 'none',
                      letterSpacing: '4px',
                      fontWeight: 600
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#0a6b6e'}
                    onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                    autoFocus
                    required
                  />
                  <button
                    type="button"
                    onClick={handleVerifyOTP}
                    disabled={isVerifyingOtp || otp.length !== 6}
                    style={{
                      padding: '12px 24px',
                      background: (isVerifyingOtp || otp.length !== 6) ? '#e0e0e0' : 'linear-gradient(135deg, #f59e0b, #d97706)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '10px',
                      fontSize: '14px',
                      fontWeight: 600,
                      cursor: (isVerifyingOtp || otp.length !== 6) ? 'not-allowed' : 'pointer',
                      whiteSpace: 'nowrap',
                      flex: '0 0 auto',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    {isVerifyingOtp ? '⏳ Verifying...' : '✅ Verify'}
                  </button>
                </div>
                <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <small style={{ color: '#999', fontSize: '12px' }}>
                    Enter the 6-digit OTP sent to your mobile
                  </small>
                  {!canResend && timer > 0 && (
                    <small style={{ color: '#0a6b6e', fontSize: '12px', fontWeight: 600 }}>
                      ⏱️ {Math.floor(timer / 60)}:{(timer % 60).toString().padStart(2, '0')}
                    </small>
                  )}
                  {canResend && !isOtpVerified && (
                    <button
                      type="button"
                      onClick={handleResendOTP}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#0a6b6e',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        textDecoration: 'underline'
                      }}
                    >
                      Resend OTP
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Sign Up Button */}
            <button
              type="submit"
              disabled={isLoading || !isOtpVerified}
              style={{
                width: '100%',
                padding: '14px',
                background: (isLoading || !isOtpVerified) ? '#666' : 'linear-gradient(135deg, #0a6b6e, #0a4b4e)',
                color: 'white',
                border: 'none',
                borderRadius: '10px',
                fontSize: '18px',
                fontWeight: 600,
                cursor: (isLoading || !isOtpVerified) ? 'not-allowed' : 'pointer',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                marginTop: '10px'
              }}
              onMouseEnter={(e) => {
                if (!isLoading && isOtpVerified) {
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
                <span>⏳ Creating Account...</span>
              ) : !isOtpVerified ? (
                <span>🔒 Verify Mobile First</span>
              ) : (
                <span>📝 Sign Up</span>
              )}
            </button>
          </form>

          <div style={{ textAlign: 'center', marginTop: '20px' }}>
            <p style={{ color: '#666', fontSize: '14px' }}>
              Already have an account?{' '}
              <Link to="/login" style={{ color: '#0a6b6e', fontWeight: 600, textDecoration: 'none' }}>
                Login
              </Link>
            </p>
            <p style={{ color: '#999', fontSize: '12px', marginTop: '8px' }}>
              ⚠️ Your Date of Birth will be used as your password
            </p>
            {!isOtpVerified && formData.mobileNumber.length === 10 && formData.aadhaarNumber.length === 12 && (
              <p style={{ color: '#f59e0b', fontSize: '11px', marginTop: '4px' }}>
                📱 Please verify your mobile number to complete signup
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ============================================
          ALREADY REGISTERED MODAL
          ============================================ */}
      {showAlreadyRegisteredModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.6)',
          backdropFilter: 'blur(8px)',
          zIndex: 10001,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          animation: 'fadeIn 0.3s ease'
        }}>
          <div style={{
            background: 'white',
            maxWidth: '450px',
            width: '100%',
            borderRadius: '20px',
            padding: '35px',
            boxShadow: '0 30px 80px rgba(0,0,0,0.35)',
            textAlign: 'center',
            animation: 'slideUp 0.4s ease'
          }}>
            <div style={{ fontSize: '56px', marginBottom: '15px' }}>⚠️</div>
            <h2 style={{ color: '#d32f2f', margin: '0', fontSize: '24px', fontWeight: 700 }}>
              Already Registered
            </h2>
            <p style={{ color: '#64748b', marginTop: '10px', fontSize: '15px' }}>
              This Aadhaar number is already registered with GTST+.
              {existingRegistrationData && existingRegistrationData.fullName && (
                <span style={{ display: 'block', marginTop: '5px' }}>
                  Registered Name: <strong>{existingRegistrationData.fullName}</strong>
                </span>
              )}
            </p>
            
            <div style={{ 
              background: '#fef3c7', 
              borderRadius: '10px', 
              padding: '12px', 
              margin: '20px 0', 
              border: '1px solid #fcd34d' 
            }}>
              <p style={{ color: '#92400e', fontSize: '13px', margin: 0 }}>
                🔐 Please login to access your account or continue your registration.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button 
                onClick={handleGoToLogin} 
                style={{
                  flex: 1, 
                  padding: '12px 20px', 
                  background: 'linear-gradient(135deg, #1a237e, #283593)',
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '10px', 
                  fontWeight: 600, 
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  transition: 'all 0.3s ease', 
                  minWidth: '140px'
                }}
                onMouseEnter={(e) => { 
                  e.target.style.transform = 'translateY(-2px)'; 
                  e.target.style.boxShadow = '0 8px 25px rgba(26, 35, 126, 0.3)'; 
                }}
                onMouseLeave={(e) => { 
                  e.target.style.transform = 'translateY(0)'; 
                  e.target.style.boxShadow = 'none'; 
                }}
              >
                🔑 Go to Login
              </button>
              <button 
                onClick={handleContinueAnyway} 
                style={{
                  flex: 1, 
                  padding: '12px 20px', 
                  background: '#64748b',
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '10px', 
                  fontWeight: 600, 
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  transition: 'all 0.3s ease', 
                  minWidth: '140px'
                }}
                onMouseEnter={(e) => { 
                  e.target.style.transform = 'translateY(-2px)'; 
                }}
                onMouseLeave={(e) => { 
                  e.target.style.transform = 'translateY(0)'; 
                }}
              >
                ❌ Cancel
              </button>
            </div>

            <div style={{ marginTop: '20px', paddingTop: '15px', borderTop: '1px solid #e2e8f0', fontSize: '12px', color: '#94a3b8' }}>
              <p style={{ margin: 0 }}>Need help? Contact us at support@givelaurelsfoundation.com</p>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (max-width: 400px) {
          .mobile-otp-row button {
            padding: 10px 14px !important;
            font-size: 13px !important;
          }
        }
      `}</style>
    </>
  );
};

export default SignUpPage;