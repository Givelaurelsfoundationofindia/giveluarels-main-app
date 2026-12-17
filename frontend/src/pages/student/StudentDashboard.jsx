// src/pages/student/StudentDashboard.jsx - PROFESSIONAL PAYMENT STATUS with REAL-TIME DATA

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import Register from '../Register';
import axiosInstance from '../../services/axiosConfig';
import QRCodeImage from '../../components/QRCodeImage';
import {
    getFeeAmount,
    formatCurrency,
    isPaymentCompleted,
    isPaymentPending,
    isPaymentFailed,
    getPaymentStatusInfo,
    formatPaymentDate,
    canMakePayment,
    getPaymentRetryStatus,
    getPaymentAmount
} from '../../utils/paymentUtils';
// Import all student page components
import StudentStudyMaterials from './StudentStudyMaterials';
import StudentExamResults from './StudentExamResults';
import { devLog, devWarn, devError } from '../../utils/logger';
import { formatDob } from '../../utils/dateUtils';
import { clearStudentNativeSession } from '../../utils/nativeSession';
import { EXAM_SCHEDULE, getHallTicketExam, getStudentExamSlot } from '../../config/examSchedule';

// Progress Circle Component
const ProgressCircle = ({ percentage, size = 50, strokeWidth = 5, color, label, icon }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (percentage / 100) * circumference;

  const getColor = () => {
    if (percentage === 100) return '#22c55e';
    if (percentage >= 70) return '#3b82f6';
    if (percentage >= 40) return '#f59e0b';
    return '#ef4444';
  };

  const displayColor = color || getColor();

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      padding: '8px 12px',
      borderRadius: '10px',
      background: 'rgba(255,255,255,0.05)',
      transition: 'all 0.3s ease',
      width: '100%'
    }}>
      <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx={size/2}
            cy={size/2}
            r={radius}
            fill="none"
            stroke="#e5e7eb"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size/2}
            cy={size/2}
            r={radius}
            fill="none"
            stroke={displayColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{
              transition: 'stroke-dashoffset 0.8s ease, stroke 0.3s ease'
            }}
          />
        </svg>
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          fontSize: '10px',
          fontWeight: 700,
          color: displayColor
        }}>
          {percentage}%
        </div>
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: '12px', fontWeight: 600, color: '#1a237e' }}>
          {icon} {label}
        </div>
        <div style={{ 
          width: '100%', 
          height: '4px', 
          background: '#e5e7eb', 
          borderRadius: '4px',
          marginTop: '4px',
          overflow: 'hidden'
        }}>
          <div style={{
            width: `${percentage}%`,
            height: '100%',
            background: displayColor,
            borderRadius: '4px',
            transition: 'width 0.8s ease'
          }} />
        </div>
      </div>
    </div>
  );
};

const resolveTabFromHash = (hashStr) => {
  const raw = (hashStr || '').replace('#', '').toLowerCase();
  if (['examresult', 'examresults', 'results', 'result'].includes(raw)) return 'examresult';
  if (['onlineexam', 'exam', 'online-exam'].includes(raw)) return 'onlineexam';
  if (['register', 'registration', 'registrationcomplete', 'registration-complete', 'registeration', 'registeration-completed', 'registerationcomplete', 'enrollment'].includes(raw)) return 'register';
  if (['profile', 'hallticket', 'studymaterials', 'examschedule', 'certificate', 'notifications', 'application', 'payment'].includes(raw)) {
    return raw === 'payment' ? 'application' : raw;
  }
  return null;
};

const StudentDashboard = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(() => {
    return resolveTabFromHash(typeof window !== 'undefined' ? window.location.hash : '') || 'profile';
  });

  useEffect(() => {
    const handleHashChange = () => {
      const tab = resolveTabFromHash(window.location.hash);
      if (tab) {
        setActiveTab(tab);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    const tab = resolveTabFromHash(location.hash);
    if (tab) {
      setActiveTab(tab);
    }
  }, [location.hash]);
  const [userData, setUserData] = useState({
    name: 'Student',
    avatar: 'S',
    role: 'Student',
    email: '',
    mobile: '',
    registrationId: ''
  });
  const [progressData, setProgressData] = useState({
    personal: 0,
    documents: 0,
    overall: 0
  });
  const [registrationStatus, setRegistrationStatus] = useState({
    isComplete: false,
    message: 'Not started'
  });
  const [toast, setToast] = useState({ show: false, message: '', isError: false });
  const [applicationData, setApplicationData] = useState(null);
  // { notFound: boolean, message: string } when the last application load
  // failed - only a real 404 means "no application"; 429/5xx/network errors
  // are temporary and must not tell a registered student to register again.
  const [applicationError, setApplicationError] = useState(null);
  const [paymentData, setPaymentData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isPaymentComplete, setIsPaymentComplete] = useState(false);
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [registrationId, setRegistrationId] = useState(null);
  const [studentStats, setStudentStats] = useState({
    totalCourses: 0,
    completedCourses: 0,
    totalAssignments: 0,
    completedAssignments: 0,
    upcomingExams: 0
  });
  const [recentActivities, setRecentActivities] = useState([]);
  const [paymentPollingInterval, setPaymentPollingInterval] = useState(null);
  const [lastPaymentCheck, setLastPaymentCheck] = useState(null);
  const [paymentRetryCount, setPaymentRetryCount] = useState(0);
  const [noPaymentFound, setNoPaymentFound] = useState(false);
  // Signed photo URLs expire after an hour (see backend resolveMediaUrl) -
  // fall back to the initial-letter avatar instead of a broken image icon.
  const [profilePhotoLoadFailed, setProfilePhotoLoadFailed] = useState(false);
  const [hallTicketData, setHallTicketData] = useState(null);
  const [hallTicketLoading, setHallTicketLoading] = useState(false);
  const [hallTicketError, setHallTicketError] = useState('');
  const [hallTicketDownloading, setHallTicketDownloading] = useState(false);
  const [selectedExamType, setSelectedExamType] = useState('mock2');
  const [examPortalUrl, setExamPortalUrl] = useState('');
  const [showExamAlertModal, setShowExamAlertModal] = useState(false);
  const [showTimetableImageModal, setShowTimetableImageModal] = useState(false);
  const hallTicketRef = useRef(null);

  // Automatically trigger Exam Alertment Popup when entering Student Dashboard after login
  useEffect(() => {
    const alreadyDismissed = sessionStorage.getItem('examAlertDismissed') === 'true';
    if (!alreadyDismissed) {
      const timer = setTimeout(() => {
        setShowExamAlertModal(true);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, []);

  // Live Countdown Timer for the Final Exam (20 December 2026 at 10:00 AM IST)
  const [examCountdown, setExamCountdown] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isLive: false
  });

  useEffect(() => {
    const targetDate = new Date(`${EXAM_SCHEDULE.finalExamIso}T10:00:00+05:30`).getTime();

    const updateTimer = () => {
      const now = new Date().getTime();
      const distance = targetDate - now;

      if (distance <= 0) {
        setExamCountdown({ days: 0, hours: 0, minutes: 0, seconds: 0, isLive: true });
      } else {
        const days = Math.floor(distance / (1000 * 60 * 60 * 24));
        const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((distance % (1000 * 60)) / 1000);
        setExamCountdown({ days, hours, minutes, seconds, isLive: false });
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleDismissExamAlert = () => {
    sessionStorage.setItem('examAlertDismissed', 'true');
    setShowExamAlertModal(false);
  };

  const handleGoToResultsFromAlert = () => {
    sessionStorage.setItem('examAlertDismissed', 'true');
    setShowExamAlertModal(false);
    setActiveTab('examresult');
    try {
      window.location.hash = '#examresult';
    } catch (e) {}
  };

  const handleGoToOnlineExamFromAlert = () => {
    sessionStorage.setItem('examAlertDismissed', 'true');
    setShowExamAlertModal(false);
    setActiveTab('onlineexam');
    try {
      window.location.hash = '#onlineexam';
    } catch (e) {}
  };

  const handleGoToHallTicketFromAlert = () => {
    sessionStorage.setItem('examAlertDismissed', 'true');
    setShowExamAlertModal(false);
    setActiveTab('hallticket');
    try {
      window.location.hash = '#hallticket';
    } catch (e) {}
  };

  // Dynamically load configured exam URL from admin settings
  useEffect(() => {
    let mounted = true;
    axiosInstance.get('/student/exam-link')
      .then((res) => {
        if (mounted && res.data?.data?.examUrl) {
          setExamPortalUrl(res.data.data.examUrl);
        }
      })
      .catch(() => {});
    return () => { mounted = false; };
  }, [activeTab]);
  // Refs (not state) for the polling loop: setInterval callbacks close over
  // whatever these were at creation time, so any check/clear inside
  // checkPaymentStatus must read a ref, never the state value, or it goes
  // stale and the interval (and the success toast) never actually stops.
  const pollingIntervalRef = useRef(null);
  const paymentCheckAttemptsRef = useRef(0);
  const successToastShownRef = useRef(false);
  // Several effects ask for the application on mount (init, tab switch,
  // location) - share one in-flight request and skip refetches of data that
  // was loaded a moment ago, instead of hitting the API once per caller.
  const applicationRequestRef = useRef(null);
  const applicationLoadedAtRef = useRef(0);
  const applicationPaidRef = useRef(false);
  const applicationRetryRef = useRef(null);
  const fetchApplicationRef = useRef(null);
  const paymentCheckRequestRef = useRef(null);

  useEffect(() => {
    if (activeTab !== 'hallticket') return undefined;
    let mounted = true;
    let initialRequest = true;
    setHallTicketData(null);
    setHallTicketLoading(true);
    const loadHallTicket = async () => {
      try {
        const response = await axiosInstance.get('/student/hall-ticket');
        if (mounted) {
          setHallTicketData(response.data.data);
          setHallTicketError('');
        }
      } catch (error) {
        if (mounted) {
          setHallTicketData(null);
          setHallTicketError(error.response?.data?.message || 'Unable to load Hall Ticket. Please try again.');
        }
      } finally {
        if (mounted && initialRequest) setHallTicketLoading(false);
        initialRequest = false;
      }
    };
    loadHallTicket();
    const refreshId = setInterval(loadHallTicket, 30000);
    return () => {
      mounted = false;
      clearInterval(refreshId);
    };
  }, [activeTab]);

  const showToast = (message, isError = false) => {
    setToast({ show: true, message, isError });
    setTimeout(() => setToast({ show: false, message: '', isError: false }), 4000);
  };

  const updateProgress = () => {
    const personalProgress = parseInt(sessionStorage.getItem('personalProgress')) || 0;
    const documentsProgress = parseInt(sessionStorage.getItem('documentsProgress')) || 0;
    const overallProgress = parseInt(sessionStorage.getItem('overallProgress')) || 0;

    setProgressData({
      personal: personalProgress,
      documents: documentsProgress,
      overall: overallProgress
    });

    updateRegistrationStatus(overallProgress);
  };

  const updateRegistrationStatus = (overall) => {
    const isPaid = isPaymentComplete || 
                   isPaymentCompleted({
                     formData: null,
                     paymentData: paymentData,
                     applicationData: applicationData
                   });
    
    if (overall === 100 || isPaid) {
      setRegistrationStatus({
        isComplete: true,
        message: '✅ Registration Complete!'
      });
    } else if (overall >= 70) {
      setRegistrationStatus({
        isComplete: false,
        message: '📝 Almost done! Complete payment.'
      });
    } else if (overall >= 40) {
      setRegistrationStatus({
        isComplete: false,
        message: '📎 Upload documents to continue.'
      });
    } else if (overall > 0) {
      setRegistrationStatus({
        isComplete: false,
        message: '📋 Fill in your personal details.'
      });
    } else {
      setRegistrationStatus({
        isComplete: false,
        message: '🆕 Start your registration.'
      });
    }
  };

  // ============================================
  // PROFESSIONAL PAYMENT STATUS CHECK
  // ============================================
  // refreshApplication: false when called from fetchApplicationData itself -
  // otherwise SUCCESS -> fetchApplicationData -> checkPaymentStatus -> SUCCESS
  // recurses forever (~10 req/s), drains the per-IP rate limit, and the
  // resulting 429s showed paid students "No Application Found".
  const runPaymentCheck = useCallback(async (regId, { refreshApplication = true } = {}) => {
    if (!regId) {
      devLog('ℹ️ No registration ID for payment check');
      setNoPaymentFound(true);
      setPaymentData(null);
      return null;
    }

    try {
      paymentCheckAttemptsRef.current += 1;
      devLog(`💰 Checking payment status for: ${regId} (Attempt ${paymentCheckAttemptsRef.current})`);

      const response = await axiosInstance.get(`/payment/registration/${regId}`);
      
      if (response.data.success && response.data.data) {
        const paymentInfo = response.data.data;
        const status = paymentInfo.paymentStatus || 'PENDING';
        
        devLog(`💰 Payment status: ${status}`, paymentInfo);
        setLastPaymentCheck(new Date());
        setPaymentData(paymentInfo);
        setNoPaymentFound(false);
        
        // Check if payment is complete
        if (status === 'SUCCESS' || status === 'success' || status === 'COMPLETED') {
          setIsPaymentComplete(true);
          setShowRegisterForm(false);
          sessionStorage.setItem('paymentCompleted', 'true');
          sessionStorage.setItem('paymentStatus', 'SUCCESS');
          sessionStorage.setItem('overallProgress', '100');
          
          // Store payment details in session for persistence
          if (paymentInfo.txnid) sessionStorage.setItem('txnid', paymentInfo.txnid);
          if (paymentInfo.amount) sessionStorage.setItem('paymentAmount', String(paymentInfo.amount));
          if (paymentInfo.hallTicketNumber) sessionStorage.setItem('hallTicketNumber', paymentInfo.hallTicketNumber);
          
          // Update progress
          setProgressData(prev => ({ ...prev, overall: 100 }));
          updateRegistrationStatus(100);
          
          // Stop polling once complete
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
            setPaymentPollingInterval(null);
          }

          // Only ever show this once per registration, full stop - not just
          // once per session. successToastShownRef alone only covers this
          // mount; sessionStorage gets wiped by logout, so a student who
          // resets their password (which requires logging out first) and
          // logs back in would otherwise see "Payment successful!" pop up
          // again for a payment they made a while ago. localStorage survives
          // logout, so it's the one that actually remembers "already told
          // this student their payment went through".
          const celebrationKey = `paymentCelebrated:${regId}`;
          const alreadyCelebrated = localStorage.getItem(celebrationKey) === 'true';
          if (!alreadyCelebrated && !successToastShownRef.current) {
            successToastShownRef.current = true;
            localStorage.setItem(celebrationKey, 'true');
            showToast("✅ Payment successful! Your registration is complete.", false);
          }

          // Payment just went through but the loaded application still
          // predates it - refresh it once (without re-checking payment).
          if (refreshApplication && !applicationPaidRef.current) {
            fetchApplicationData({ force: true, checkPayment: false });
          }

        } else if (status === 'FAILED' || status === 'failed') {
          setIsPaymentComplete(false);
          setShowRegisterForm(true);
          sessionStorage.setItem('paymentStatus', 'FAILED');
          sessionStorage.removeItem('paymentCompleted');

          // Stop polling on failure
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
            setPaymentPollingInterval(null);
          }

        } else if (status === 'PENDING' || status === 'INITIATED' || status === 'CREATED') {
          setIsPaymentComplete(false);
          setShowRegisterForm(true);
          sessionStorage.setItem('paymentStatus', 'PENDING');
          sessionStorage.removeItem('paymentCompleted');

          // Continue polling if not complete
          if (!pollingIntervalRef.current && paymentCheckAttemptsRef.current < 30) {
            startPaymentPolling(regId);
          }
        }
        
        return paymentInfo;
      } else {
        devLog('ℹ️ No payment record found for this registration');
        setNoPaymentFound(true);
        setPaymentData(null);
        return null;
      }
    } catch (error) {
      devError('❌ Error checking payment status:', error);
      if (error.response?.status === 404) {
        devLog('ℹ️ No payment record found yet');
        setNoPaymentFound(true);
        setPaymentData(null);
      } else {
        setNoPaymentFound(false);
      }
      return null;
    }
  }, [activeTab, showToast]);

  // Mount-time effects (location, tab, application load) each ask for the
  // payment status at once - callers share the request already in flight.
  const checkPaymentStatus = useCallback((regId, options) => {
    if (paymentCheckRequestRef.current) return paymentCheckRequestRef.current;
    const request = runPaymentCheck(regId, options).finally(() => {
      paymentCheckRequestRef.current = null;
    });
    paymentCheckRequestRef.current = request;
    return request;
  }, [runPaymentCheck]);

  // ============================================
  // START PAYMENT POLLING
  // ============================================
  const startPaymentPolling = useCallback((regId) => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
      setPaymentPollingInterval(null);
    }

    if (isPaymentComplete) {
      return;
    }

    devLog('🔄 Starting payment status polling...');

    // Check immediately
    checkPaymentStatus(regId);

    // Then check every 15 seconds (less frequent for better UX)
    const interval = setInterval(() => {
      checkPaymentStatus(regId);
    }, 15000);

    pollingIntervalRef.current = interval;
    setPaymentPollingInterval(interval);
  }, [checkPaymentStatus, isPaymentComplete]);

  const stopPaymentPolling = useCallback(() => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
      setPaymentPollingInterval(null);
      devLog('⏹️ Payment polling stopped');
    }
  }, []);

  const refreshPaymentStatus = useCallback(async () => {
    const regId = registrationId || sessionStorage.getItem('registrationId');
    if (!regId) {
      showToast('⚠️ No registration ID found', true);
      return;
    }
    
    showToast('🔄 Checking payment status...', false);
    setPaymentRetryCount(prev => prev + 1);
    await checkPaymentStatus(regId);
  }, [registrationId, checkPaymentStatus, showToast]);

  // ============================================
  // FETCH APPLICATION DATA
  // ============================================
  const fetchApplicationData = useCallback(async ({ force = false, checkPayment = true } = {}) => {
    const regId = sessionStorage.getItem('registrationId') || registrationId;
    if (!regId) {
      devLog('No registration ID found');
      return;
    }
    if (applicationRequestRef.current) return applicationRequestRef.current;
    if (!force && Date.now() - applicationLoadedAtRef.current < 5000) return;

    setRegistrationId(regId);
    setLoading(true);
    const request = (async () => {
      try {
        // mobile proves this session owns the registration - registration IDs
        // are sequential, so the endpoint requires it before returning PII.
        const ownerMobile = sessionStorage.getItem('studentMobile') || '';
        const response = await axiosInstance.get(`/registration/${regId}`, { params: { mobile: ownerMobile } });
        if (response.data.success && response.data.data) {
          const data = response.data.data;
          applicationLoadedAtRef.current = Date.now();
          const isPaidServer = data.stepCompletedPayment === true || 
                               data.paymentStatus === 'SUCCESS' || 
                               data.paymentStatus === 'COMPLETED';
          applicationPaidRef.current = isPaidServer;
          clearTimeout(applicationRetryRef.current);
          setApplicationError(null);
          setApplicationData(data);
          if (data && (data.classLevel || data.studentClass || data.class)) sessionStorage.setItem('studentClass', data.classLevel || data.studentClass || data.class);

          // Synchronize payment status with server truth
          if (isPaidServer) {
            setIsPaymentComplete(true);
            sessionStorage.setItem('paymentCompleted', 'true');
            sessionStorage.setItem('paymentStatus', 'SUCCESS');
          } else {
            setIsPaymentComplete(false);
            sessionStorage.removeItem('paymentCompleted');
            sessionStorage.setItem('paymentStatus', data.paymentStatus || 'PENDING');
          }

          // Update user data with registration info
          setUserData(prev => ({
            ...prev,
            name: data.fullName || (data.firstName ? `${data.firstName} ${data.lastName || ''}`.trim() : prev.name),
            email: data.email || '',
            mobile: data.mobile || prev.mobile,
            registrationId: data.registrationId
          }));

          // Calculate stats
          setStudentStats({
            totalCourses: 8,
            completedCourses: data.stepCompletedPayment ? 0 : 0,
            totalAssignments: 12,
            completedAssignments: 0,
            upcomingExams: data.stepCompletedPayment ? 2 : 0
          });

          // Add recent activities
          const activities = [];
          if (data.stepCompletedBasic) {
            activities.push({ id: 1, action: 'Personal details completed', time: 'Recently' });
          }
          if (data.stepCompletedDocuments) {
            activities.push({ id: 2, action: 'Documents uploaded', time: 'Recently' });
          }
          if (data.stepCompletedPayment) {
            activities.push({ id: 3, action: 'Payment completed', time: 'Recently' });
          }
          if (activities.length === 0) {
            activities.push({ id: 0, action: 'Registration started', time: 'Just now' });
          }
          setRecentActivities(activities);

          // Check payment status after getting registration data - never
          // let that check call back into this function (see above).
          if (checkPayment) await checkPaymentStatus(regId, { refreshApplication: false });
        }
      } catch (error) {
        devError('Error fetching application data:', error);
        const status = error.response?.status;
        setApplicationError({
          notFound: status === 404,
          message: status === 429
            ? 'Too many requests right now. Retrying automatically in a few seconds...'
            : (error.response?.data?.message || 'We could not load your application. Please check your connection and try again.')
        });
        // Temporary failures (rate limit, server, network) retry once on their
        // own; 403/404 are definitive and wait for the student.
        if (!status || status === 429 || status >= 500) {
          clearTimeout(applicationRetryRef.current);
          applicationRetryRef.current = setTimeout(
            () => fetchApplicationRef.current?.({ force: true }),
            status === 429 ? 15000 : 5000
          );
        }
      } finally {
        applicationRequestRef.current = null;
        setLoading(false);
      }
    })();
    applicationRequestRef.current = request;
    return request;
  }, [registrationId, checkPaymentStatus]);
  fetchApplicationRef.current = fetchApplicationData;

  // ============================================
  // CHECK REGISTRATION STATUS
  // ============================================
  const checkRegistrationStatus = useCallback(async () => {
    let regId = sessionStorage.getItem('registrationId') || localStorage.getItem('registrationId');
    if (!regId && typeof window !== 'undefined') {
      const urlParam = new URLSearchParams(window.location.search).get('registrationId') || new URLSearchParams(window.location.search).get('regId');
      if (urlParam) {
        regId = urlParam.trim().toUpperCase();
        sessionStorage.setItem('registrationId', regId);
      }
    }

    // Session lost (fresh login / logout+signup)? Recover the registration
    // from the backend using the Aadhaar number — the server is the source
    // of truth, not sessionStorage.
    if (!regId) {
      const aadhaar = sessionStorage.getItem('aadhaarNumber') || sessionStorage.getItem('studentAadhaar');
      if (aadhaar) {
        try {
          const res = await axiosInstance.post('/registration/check-by-aadhaar', {
            aadhaarNumber: aadhaar,
            mobile: sessionStorage.getItem('studentMobile') || ''
          });
          const existing = res.data?.data;
          if (res.data.success && existing?.registrationId) {
            regId = existing.registrationId;
            const isExistingPaid = existing.paymentStatus === 'SUCCESS' || 
                                   existing.paymentStatus === 'COMPLETED' || 
                                   existing.stepCompletedPayment === true;
            if (isExistingPaid) {
              sessionStorage.setItem('paymentCompleted', 'true');
              sessionStorage.setItem('paymentStatus', 'SUCCESS');
            } else {
              sessionStorage.removeItem('paymentCompleted');
              sessionStorage.setItem('paymentStatus', existing.paymentStatus || 'PENDING');
            }
            if (existing.hallTicketNumber) sessionStorage.setItem('hallTicketNumber', existing.hallTicketNumber);
            if (existing.fullName) sessionStorage.setItem('studentName', existing.fullName);
            devLog('🔎 Recovered registration from Aadhaar:', regId);
          }
        } catch {
          // 404 = genuinely not registered yet — the register tab handles it
        }
      }
    }

    // Check if payment is already completed
    const paymentCompleted = sessionStorage.getItem('paymentCompleted') === 'true';
    const paymentStatus = sessionStorage.getItem('paymentStatus');
    
    // Check if we have stored payment data
    const storedTxnId = sessionStorage.getItem('txnid');
    const storedAmount = sessionStorage.getItem('paymentAmount');
    
    if (paymentCompleted || paymentStatus === 'SUCCESS' || paymentStatus === 'success') {
      setIsPaymentComplete(true);
      setShowRegisterForm(false);
      
      // Try to reconstruct payment data from session
      if (storedTxnId || storedAmount) {
        setPaymentData({
          txnid: storedTxnId || 'N/A',
          amount: storedAmount || '0',
          paymentStatus: 'SUCCESS',
          hallTicketNumber: sessionStorage.getItem('hallTicketNumber') || 'N/A'
        });
        setNoPaymentFound(false);
      }
      
      if (regId) {
        await fetchApplicationData();
        const hashTab = resolveTabFromHash(window.location.hash);
        if (hashTab) {
          setActiveTab(hashTab);
        }
        return;
      }
    }
    
    const hashTab = resolveTabFromHash(window.location.hash);
    if (!regId) {
      if (hashTab === 'examresult' || hashTab === 'onlineexam') {
        setActiveTab(hashTab);
        return;
      }
      setShowRegisterForm(true);
      setActiveTab('register');
      return;
    }

    setRegistrationId(regId);
    await fetchApplicationData();
    if (hashTab) {
      setActiveTab(hashTab);
    }
  }, [fetchApplicationData]);

  // ============================================
  // REFETCH DATA ON TAB SWITCH
  // ============================================
  useEffect(() => {
    // When switching to application or payment tab, refresh data
    if (activeTab === 'application' || activeTab === 'payment') {
      const regId = registrationId || sessionStorage.getItem('registrationId');
      if (regId) {
        devLog(`🔄 Refreshing data for tab: ${activeTab}`);
        // Refresh application data
        fetchApplicationData();
        // Refresh payment status
        checkPaymentStatus(regId);
      } else {
        // No registration yet: resolve the "checking" state so the tab shows
        // the "No Payment Found -> Go to Registration" card instead of an
        // endless spinner.
        setNoPaymentFound(true);
        setPaymentData(null);
      }
    }
    
    // Keep active tab as register to let renderRegisterTab display enrollment completion or form
  }, [activeTab]); // Re-run when activeTab changes

  // ============================================
  // EFFECTS
  // ============================================
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const paymentStatus = params.get('payment');
    const txnid = params.get('txnid');
    
    if (paymentStatus === 'success' && txnid) {
      const regId = params.get('registrationId') || params.get('udf1') || sessionStorage.getItem('registrationId');
      if (regId) {
        showToast("✅ Payment successful! Verifying...", false);
        setTimeout(() => {
          checkPaymentStatus(regId);
          startPaymentPolling(regId);
        }, 1000);
      }
    } else if (paymentStatus === 'failure') {
      showToast("❌ Payment failed. Please try again.", true);
      setIsPaymentComplete(false);
      setShowRegisterForm(true);
      setActiveTab('register');
    }
    
    // Check existing payment status on load
    const regId = sessionStorage.getItem('registrationId');
    if (regId) {
      // First check if payment is already completed in session
      const paymentCompleted = sessionStorage.getItem('paymentCompleted') === 'true';
      const paymentStatus = sessionStorage.getItem('paymentStatus');
      
      if (paymentCompleted || paymentStatus === 'SUCCESS' || paymentStatus === 'success') {
        setIsPaymentComplete(true);
        setShowRegisterForm(false);
        const hashTab = resolveTabFromHash(window.location.hash);
        if (hashTab) {
          setActiveTab(hashTab);
        }
        // Try to reconstruct payment data
        const storedTxnId = sessionStorage.getItem('txnid');
        const storedAmount = sessionStorage.getItem('paymentAmount');
        if (storedTxnId || storedAmount) {
          setPaymentData({
            txnid: storedTxnId || 'N/A',
            amount: storedAmount || '0',
            paymentStatus: 'SUCCESS',
            hallTicketNumber: sessionStorage.getItem('hallTicketNumber') || 'N/A'
          });
          setNoPaymentFound(false);
        }
        setTimeout(() => fetchApplicationData(), 500);
      } else {
        setTimeout(() => {
          checkPaymentStatus(regId);
          if (!isPaymentComplete) {
            startPaymentPolling(regId);
          }
        }, 500);
      }
    }
  }, [location]);

  // Respond to hash navigation
  useEffect(() => {
    const tab = resolveTabFromHash(location.hash);
    if (tab) {
      setActiveTab(tab);
    }
  }, [location.hash]);

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      stopPaymentPolling();
      clearTimeout(applicationRetryRef.current);
    };
  }, [stopPaymentPolling]);

  // Initialize dashboard
  useEffect(() => {
    const isDirectResultView = typeof window !== 'undefined' && (
      window.location.hash.includes('examresult') ||
      window.location.hash.includes('result') ||
      new URLSearchParams(window.location.search).has('registrationId') ||
      new URLSearchParams(window.location.search).has('regId')
    );
    const isLoggedIn = sessionStorage.getItem('studentLoggedIn') || isDirectResultView;
    if (!isLoggedIn) {
      navigate('/login');
      return;
    }

    const name = sessionStorage.getItem('studentName') || 'Student';
    setUserData(prev => ({
      ...prev,
      name: name,
      avatar: name.charAt(0).toUpperCase()
    }));

    checkRegistrationStatus();
    updateProgress();

    const handleStorageChange = (e) => {
      if (e.key === 'personalProgress' || e.key === 'documentsProgress' || e.key === 'overallProgress') {
        updateProgress();
      }
    };

    window.addEventListener('storage', handleStorageChange);

    const handleProgressUpdate = (e) => {
      if (e.detail) {
        const newProgress = {
          personal: e.detail.personal || 0,
          documents: e.detail.documents || 0,
          overall: e.detail.overall || 0
        };
        
        setProgressData(newProgress);
        updateRegistrationStatus(newProgress.overall);
        
        sessionStorage.setItem('personalProgress', String(newProgress.personal));
        sessionStorage.setItem('documentsProgress', String(newProgress.documents));
        sessionStorage.setItem('overallProgress', String(newProgress.overall));
      }
    };

    window.addEventListener('progressUpdate', handleProgressUpdate);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('progressUpdate', handleProgressUpdate);
      stopPaymentPolling();
    };
  }, [navigate]);

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      stopPaymentPolling();
      sessionStorage.clear();
      clearStudentNativeSession();
      navigate('/login');
    }
  };

  const formatDate = (dateString) => formatDob(dateString, 'Not provided');

  // Time-based greeting, computed from the visitor's own device clock (i.e.
  // their local timezone) rather than the server's.
  const getTimeBasedGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const getPaymentStatusDisplay = () => {
    const rawStatus = paymentData?.paymentStatus || 
                      applicationData?.paymentStatus || 
                      sessionStorage.getItem('paymentStatus');
    
    if (rawStatus) {
      const status = String(rawStatus).toUpperCase();
      switch (status) {
        case 'SUCCESS':
        case 'COMPLETED':
          return { 
            status: 'SUCCESS', 
            color: '#22c55e', 
            icon: '✅', 
            label: 'Payment Successful',
            description: 'Your payment has been confirmed. Registration is complete!'
          };
        case 'FAILED':
        case 'FAILURE':
          return { 
            status: 'FAILED', 
            color: '#ef4444', 
            icon: '❌', 
            label: 'Payment Failed',
            description: 'Your payment could not be processed. Please try again.'
          };
        case 'INITIATED':
          return { 
            status: 'INITIATED', 
            color: '#3b82f6', 
            icon: '🔄', 
            label: 'Payment Initiated',
            description: 'Your payment has been initiated. Waiting for confirmation...'
          };
        case 'CREATED':
          return { 
            status: 'CREATED', 
            color: '#8b5cf6', 
            icon: '📝', 
            label: 'Payment Created',
            description: 'Payment order created. Complete the transaction.'
          };
        case 'PENDING':
          return { 
            status: 'PENDING', 
            color: '#f59e0b', 
            icon: '⏳', 
            label: 'Payment Pending',
            description: 'Your payment is pending. Please complete the transaction.'
          };
        default:
          break;
      }
    }

    // If no payment data found
    if (noPaymentFound) {
      return { 
        status: 'PENDING', 
        color: '#f59e0b', 
        icon: '⏳', 
        label: 'Payment Pending',
        description: 'Payment has not been completed yet for this registration.'
      };
    }
    
    if (!paymentData && !applicationData) {
      return { 
        status: 'CHECKING', 
        color: '#3b82f6', 
        icon: '⏳', 
        label: 'Checking payment status...',
        description: 'Please wait while we verify your payment status.'
      };
    }

    return { 
      status: 'PENDING', 
      color: '#f59e0b', 
      icon: '⏳', 
      label: 'Payment Pending',
      description: 'Your payment is pending. Please complete the transaction.'
    };
  };

  const paymentStatusInfo = getPaymentStatusDisplay();
  
  // Real payment completion strictly verified from server data
  const isPaidFromApp = Boolean(
    applicationData && (
      applicationData.stepCompletedPayment === true ||
      applicationData.paymentStatus === 'SUCCESS' ||
      applicationData.paymentStatus === 'COMPLETED'
    )
  );
  const isPaidFromPayment = Boolean(
    paymentData && (
      paymentData.paymentStatus === 'SUCCESS' ||
      paymentData.paymentStatus === 'COMPLETED'
    )
  );
  const isAppPending = Boolean(
    applicationData && (
      applicationData.paymentStatus === 'PENDING' ||
      applicationData.stepCompletedPayment === false
    )
  );
  const isPaidFromSession = Boolean(
    (sessionStorage.getItem('paymentCompleted') === 'true' ||
     sessionStorage.getItem('paymentStatus') === 'SUCCESS' ||
     sessionStorage.getItem('paymentStatus') === 'COMPLETED') &&
    !isAppPending
  );

  const isPaymentCompleteFinal = Boolean(
    isPaidFromApp ||
    isPaidFromPayment ||
    (isPaymentComplete && !isAppPending) ||
    isPaidFromSession
  );

  // ============================================
  // GET MENU ITEMS
  // ============================================
  const getMenuItems = () => {
    const items = [];
    const isPaid = isPaymentCompleteFinal;
    
    // Menu order: Profile, Registration, Application & Payment Status,
    // Hall Ticket, Study Materials, Online Exam, Exam Schedule, Results, Certificate, Notifications
    items.push({ 
      path: '#profile', 
      label: 'Profile', 
      icon: 'fa-user', 
      iconColor: '#38bdf8', 
      tab: 'profile' 
    });

    if (!isPaid) {
      items.push({
        path: '#register',
        label: 'Registration',
        icon: 'fa-edit',
        iconColor: '#22c55e',
        tab: 'register'
      });
    } else {
      items.push({
        path: '#register',
        label: 'Registration\nComplete',
        icon: 'fa-check-circle',
        iconColor: '#22c55e',
        tab: 'register',
        isComplete: true,
        badgeType: 'check'
      });
    }

    items.push({
      path: '#application',
      label: 'Application &\nPayment Status',
      icon: 'fa-file-invoice-dollar',
      iconColor: '#38bdf8',
      tab: 'application',
      badgeType: isPaid ? 'done' : 'pending'
    });

    items.push({ 
      path: '#hallticket', 
      label: 'Hall Ticket', 
      icon: 'fa-id-badge', 
      iconColor: '#fbbf24', 
      tab: 'hallticket' 
    });

    items.push({ 
      path: '#studymaterials', 
      label: 'Study Materials', 
      icon: 'fa-book-open', 
      iconColor: '#38bdf8', 
      tab: 'studymaterials', 
      locked: !isPaid 
    });

    items.push({ 
      path: '#onlineexam', 
      label: 'Online Exam', 
      icon: 'fa-desktop', 
      iconColor: '#818cf8', 
      tab: 'onlineexam' 
    });

    items.push({ 
      path: '#examschedule', 
      label: 'Exam Schedule', 
      icon: 'fa-calendar-alt', 
      iconColor: '#f472b6', 
      tab: 'examschedule' 
    });

    items.push({ 
      path: '#examresult', 
      label: 'Results', 
      icon: 'fa-chart-bar', 
      iconColor: '#2dd4bf', 
      tab: 'examresult' 
    });

    items.push({ 
      path: '#certificate', 
      label: 'Certificate', 
      icon: 'fa-award', 
      iconColor: '#facc15', 
      tab: 'certificate' 
    });

    items.push({ 
      path: '#notifications', 
      label: 'Notifications', 
      icon: 'fa-bell', 
      iconColor: '#fb7185', 
      tab: 'notifications',
      badgeType: 'count',
      badgeValue: '3'
    });

    return items;
  };

  const menuItems = getMenuItems();

  const isActive = (tab) => activeTab === tab;

  useEffect(() => {
    if (isPaymentCompleteFinal) {
      setShowRegisterForm(false);
    }
  }, [isPaymentCompleteFinal]);

  // ============================================
  // PROFESSIONAL PAYMENT STATUS TAB
  // ============================================
  const renderPaymentStatus = () => {
    if (loading) {
      return (
        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div style={{
            width: '50px',
            height: '50px',
            border: '4px solid #e2e8f0',
            borderTop: '4px solid #1a237e',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 20px'
          }} />
          <p style={{ color: '#64748b', fontSize: '16px' }}>Loading payment details...</p>
        </div>
      );
    }

    const statusInfo = getPaymentStatusDisplay();
    const isSuccess = statusInfo.status === 'SUCCESS';
    const isFailed = statusInfo.status === 'FAILED';
    const isNotFound = statusInfo.status === 'NOT_FOUND';
    const isPending = statusInfo.status === 'PENDING' || statusInfo.status === 'INITIATED' || statusInfo.status === 'CREATED';
    const isChecking = statusInfo.status === 'CHECKING';

    // ============================================
    // NO PAYMENT FOUND
    // ============================================
    if (isNotFound) {
      return (
        <div style={{
          background: 'white',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
          maxWidth: '700px',
          margin: '0 auto'
        }}>
          <div style={{
            padding: '40px',
            textAlign: 'center',
            background: 'linear-gradient(135deg, #f8fafc, #f1f5f9)'
          }}>
            <div style={{ fontSize: '64px', marginBottom: '16px' }}>📭</div>
            <h2 style={{ color: '#1e293b', margin: '0 0 8px', fontSize: '24px' }}>No Payment Found</h2>
            <p style={{ color: '#64748b', fontSize: '16px', marginBottom: '24px' }}>
              You haven't initiated any payment yet for this registration.
            </p>
            <button
              onClick={() => setActiveTab('register')}
              style={{
                padding: '12px 32px',
                background: 'linear-gradient(135deg, #1a237e, #283593)',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                cursor: 'pointer',
                fontWeight: '600',
                fontSize: '16px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              💳 Go to Registration
            </button>
          </div>
          <div style={{
            padding: '20px 24px',
            background: '#fef3c7',
            borderTop: '1px solid #fcd34d'
          }}>
            <p style={{ margin: 0, color: '#92400e', fontSize: '14px' }}>
              <strong>ℹ️ Information:</strong> Please complete your registration and payment to access all features.
            </p>
          </div>
        </div>
      );
    }

    // ============================================
    // CHECKING STATUS
    // ============================================
    if (isChecking) {
      return (
        <div style={{
          background: 'white',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
          maxWidth: '700px',
          margin: '0 auto',
          textAlign: 'center',
          padding: '40px'
        }}>
          <div style={{
            width: '60px',
            height: '60px',
            border: '4px solid #e2e8f0',
            borderTop: '4px solid #1a237e',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 20px'
          }} />
          <h3 style={{ color: '#1a237e', marginBottom: '8px' }}>Checking Payment Status</h3>
          <p style={{ color: '#64748b' }}>Please wait while we verify your payment status...</p>
          {lastPaymentCheck && (
            <p style={{ fontSize: '12px', color: '#94a3b8', marginTop: '12px' }}>
              Last checked: {lastPaymentCheck.toLocaleTimeString()}
            </p>
          )}
        </div>
      );
    }

    // ============================================
    // SUCCESS - Payment Successful
    // ============================================
    if (isSuccess) {
      const amount = paymentData?.amount || sessionStorage.getItem('paymentAmount') || '0';
      const txnid = paymentData?.txnid || sessionStorage.getItem('txnid') || 'N/A';
      const paymentDate = paymentData?.paymentDate || new Date().toISOString();

      return (
        <div style={{
          background: 'white',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
          maxWidth: '800px',
          margin: '0 auto'
        }}>
          {/* Success Header */}
          <div style={{
            padding: '30px',
            background: 'linear-gradient(135deg, #22c55e, #16a34a)',
            color: 'white',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '64px', marginBottom: '8px' }}>✅</div>
            <h2 style={{ margin: '0', fontSize: '28px' }}>Payment Successful!</h2>
            <p style={{ margin: '8px 0 0', opacity: 0.9, fontSize: '16px' }}>
              Your registration for GTST+ Scholarship Exam 2026 is confirmed
            </p>
            {lastPaymentCheck && (
              <p style={{ margin: '4px 0 0', opacity: 0.7, fontSize: '12px' }}>
                Last updated: {lastPaymentCheck.toLocaleTimeString()}
              </p>
            )}
          </div>

          {/* Payment Details */}
          <div style={{ padding: '24px' }}>
            <h3 style={{ color: '#1a237e', margin: '0 0 16px', fontSize: '18px', borderBottom: '2px solid #e2e8f0', paddingBottom: '12px' }}>
              💳 Payment Details
            </h3>
            <div className="dash-grid-2col" style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px'
            }}>
              <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: '8px' }}>
                <div style={{ color: '#64748b', fontSize: '12px' }}>Transaction ID</div>
                <div style={{ fontWeight: 600, color: '#1a237e', fontSize: '14px', wordBreak: 'break-all' }}>
                  {txnid}
                </div>
              </div>
              <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: '8px' }}>
                <div style={{ color: '#64748b', fontSize: '12px' }}>Amount Paid</div>
                <div style={{ fontWeight: 700, color: '#1a237e', fontSize: '24px' }}>
                  ₹{Number(amount).toFixed(0)}
                </div>
              </div>
              <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: '8px' }}>
                <div style={{ color: '#64748b', fontSize: '12px' }}>Payment Date</div>
                <div style={{ fontWeight: 600, color: '#1a237e' }}>
                  {new Date(paymentDate).toLocaleDateString('en-IN', {
                    day: '2-digit', month: 'short', year: 'numeric',
                    hour: '2-digit', minute: '2-digit'
                  })}
                </div>
              </div>
              <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: '8px' }}>
                <div style={{ color: '#64748b', fontSize: '12px' }}>Status</div>
                <div style={{ fontWeight: 600, color: '#22c55e' }}>✅ SUCCESS</div>
              </div>
            </div>

            {/* Student Info */}
            <h3 style={{ color: '#1a237e', margin: '20px 0 16px', fontSize: '18px', borderBottom: '2px solid #e2e8f0', paddingBottom: '12px' }}>
              👤 Student Information
            </h3>
            <div className="dash-grid-2col" style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px'
            }}>
              <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: '8px' }}>
                <div style={{ color: '#64748b', fontSize: '12px' }}>Student Name</div>
                <div style={{ fontWeight: 600, color: '#1a237e' }}>
                  {paymentData?.studentName || applicationData?.fullName || userData.name || 'N/A'}
                </div>
              </div>
              <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: '8px' }}>
                <div style={{ color: '#64748b', fontSize: '12px' }}>Class</div>
                <div style={{ fontWeight: 600, color: '#1a237e' }}>
                  {paymentData?.class || applicationData?.classLevel || 'N/A'}
                </div>
              </div>
              <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: '8px' }}>
                <div style={{ color: '#64748b', fontSize: '12px' }}>School</div>
                <div style={{ fontWeight: 600, color: '#1a237e' }}>
                  {paymentData?.schoolName || applicationData?.schoolName || 'N/A'}
                </div>
              </div>
              <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: '8px' }}>
                <div style={{ color: '#64748b', fontSize: '12px' }}>Registration ID</div>
                <div style={{ fontWeight: 600, color: '#1a237e', fontSize: '13px', wordBreak: 'break-all' }}>
                  {paymentData?.registrationId || applicationData?.registrationId || 'N/A'}
                </div>
              </div>
            </div>

            {/* Next Steps */}
            <div style={{
              marginTop: '20px',
              padding: '16px 20px',
              background: '#fef3c7',
              borderRadius: '10px',
              border: '1px solid #fcd34d'
            }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <span style={{ fontSize: '24px' }}>📌</span>
                <div>
                  <strong style={{ color: '#92400e' }}>Next Steps</strong>
                  <ul style={{ margin: '4px 0 0', paddingLeft: '20px', color: '#78350f', fontSize: '14px' }}>
                    <li>Your hall ticket will be sent to your registered email</li>
                    <li>Exam date and venue details will be communicated via SMS and email</li>
                    <li>Keep your registration ID and hall ticket number for future reference</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // ============================================
    // FAILED - Payment Failed
    // ============================================
    if (isFailed) {
      const amount = paymentData?.amount || sessionStorage.getItem('paymentAmount') || '0';
      const txnid = paymentData?.txnid || sessionStorage.getItem('txnid') || 'N/A';

      return (
        <div style={{
          background: 'white',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
          maxWidth: '700px',
          margin: '0 auto'
        }}>
          <div style={{
            padding: '30px',
            background: 'linear-gradient(135deg, #ef4444, #dc2626)',
            color: 'white',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '64px', marginBottom: '8px' }}>❌</div>
            <h2 style={{ margin: '0', fontSize: '28px' }}>Payment Failed</h2>
            <p style={{ margin: '8px 0 0', opacity: 0.9, fontSize: '16px' }}>
              Your payment could not be processed
            </p>
            {lastPaymentCheck && (
              <p style={{ margin: '4px 0 0', opacity: 0.7, fontSize: '12px' }}>
                Last checked: {lastPaymentCheck.toLocaleTimeString()}
              </p>
            )}
          </div>

          <div style={{ padding: '24px' }}>
            <h3 style={{ color: '#1a237e', margin: '0 0 16px', fontSize: '18px', borderBottom: '2px solid #e2e8f0', paddingBottom: '12px' }}>
              💳 Payment Details
            </h3>
            <div className="dash-grid-2col" style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px'
            }}>
              <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: '8px' }}>
                <div style={{ color: '#64748b', fontSize: '12px' }}>Transaction ID</div>
                <div style={{ fontWeight: 600, color: '#1a237e', wordBreak: 'break-all' }}>
                  {txnid}
                </div>
              </div>
              <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: '8px' }}>
                <div style={{ color: '#64748b', fontSize: '12px' }}>Amount</div>
                <div style={{ fontWeight: 700, color: '#1a237e', fontSize: '20px' }}>
                  ₹{Number(amount).toFixed(0)}
                </div>
              </div>
              <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: '8px' }}>
                <div style={{ color: '#64748b', fontSize: '12px' }}>Status</div>
                <div style={{ fontWeight: 600, color: '#ef4444' }}>❌ FAILED</div>
              </div>
            </div>

            <div style={{
              marginTop: '20px',
              padding: '16px',
              background: '#fef2f2',
              borderRadius: '10px',
              border: '1px solid #fecaca',
              textAlign: 'center'
            }}>
              <p style={{ color: '#991b1b', margin: 0 }}>
                ⚠️ If the amount was deducted from your account, please contact support.
              </p>
            </div>

            <div style={{ marginTop: '20px', display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                onClick={() => setActiveTab('register')}
                style={{
                  padding: '12px 32px',
                  background: 'linear-gradient(135deg, #1a237e, #283593)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '16px'
                }}
              >
                🔄 Retry Payment
              </button>
              <button
                onClick={refreshPaymentStatus}
                style={{
                  padding: '12px 32px',
                  background: '#64748b',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '16px'
                }}
              >
                🔄 Refresh Status
              </button>
            </div>
          </div>
        </div>
      );
    }

    // ============================================
    // PENDING - Payment Pending/Initiated
    // ============================================
    if (isPending) {
      const amount = paymentData?.amount || sessionStorage.getItem('paymentAmount') || '0';
      const statusLabel = paymentData?.paymentStatus || 'PENDING';

      return (
        <div style={{
          background: 'white',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
          maxWidth: '700px',
          margin: '0 auto'
        }}>
          <div style={{
            padding: '30px',
            background: 'linear-gradient(135deg, #f59e0b, #d97706)',
            color: 'white',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '64px', marginBottom: '8px' }}>
              {statusLabel === 'INITIATED' ? '🔄' : '⏳'}
            </div>
            <h2 style={{ margin: '0', fontSize: '28px' }}>
              Payment {statusLabel}
            </h2>
            <p style={{ margin: '8px 0 0', opacity: 0.9, fontSize: '16px' }}>
              {statusLabel === 'INITIATED' ? 'Payment has been initiated. Waiting for confirmation...' :
               statusLabel === 'CREATED' ? 'Payment order created. Complete the transaction.' :
               'Your payment has not been completed yet'}
            </p>
            {paymentPollingInterval && (
              <p style={{ margin: '4px 0 0', opacity: 0.7, fontSize: '12px' }}>
                🔄 Auto-checking for updates every 15 seconds
              </p>
            )}
            {lastPaymentCheck && (
              <p style={{ margin: '4px 0 0', opacity: 0.7, fontSize: '12px' }}>
                Last checked: {lastPaymentCheck.toLocaleTimeString()}
              </p>
            )}
          </div>

          <div style={{ padding: '24px' }}>
            <h3 style={{ color: '#1a237e', margin: '0 0 16px', fontSize: '18px', borderBottom: '2px solid #e2e8f0', paddingBottom: '12px' }}>
              💳 Payment Details
            </h3>
            <div className="dash-grid-2col" style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px'
            }}>
              <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: '8px' }}>
                <div style={{ color: '#64748b', fontSize: '12px' }}>Status</div>
                <div style={{ fontWeight: 600, color: '#f59e0b' }}>
                  {statusLabel}
                  {paymentPollingInterval && ' 🔄'}
                </div>
              </div>
              <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: '8px' }}>
                <div style={{ color: '#64748b', fontSize: '12px' }}>Amount</div>
                <div style={{ fontWeight: 700, color: '#1a237e', fontSize: '20px' }}>
                  ₹{Number(amount).toFixed(0)}
                </div>
              </div>
              {paymentData?.txnid && (
                <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: '8px', gridColumn: '1 / -1' }}>
                  <div style={{ color: '#64748b', fontSize: '12px' }}>Transaction ID</div>
                  <div style={{ fontWeight: 600, color: '#1a237e', wordBreak: 'break-all' }}>
                    {paymentData.txnid}
                  </div>
                </div>
              )}
            </div>

            <div style={{
              marginTop: '20px',
              padding: '16px',
              background: '#fef3c7',
              borderRadius: '10px',
              border: '1px solid #fcd34d',
              textAlign: 'center'
            }}>
              <p style={{ color: '#92400e', margin: 0 }}>
                💳 Please complete your payment to confirm your registration.
              </p>
            </div>

            <div style={{ marginTop: '20px', display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                onClick={() => setActiveTab('register')}
                style={{
                  padding: '12px 32px',
                  background: 'linear-gradient(135deg, #1a237e, #283593)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '16px'
                }}
              >
                💳 Go to Payment
              </button>
              <button
                onClick={refreshPaymentStatus}
                style={{
                  padding: '12px 32px',
                  background: '#3b82f6',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '16px'
                }}
              >
                🔄 Check Status Now
              </button>
            </div>
          </div>
        </div>
      );
    }

    // ============================================
    // DEFAULT / UNKNOWN
    // ============================================
    return (
      <div style={{
        background: 'white',
        borderRadius: '16px',
        border: '1px solid #e2e8f0',
        overflow: 'hidden',
        maxWidth: '700px',
        margin: '0 auto',
        padding: '40px',
        textAlign: 'center'
      }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>❓</div>
        <h3 style={{ color: '#1a237e' }}>Unable to Determine Payment Status</h3>
        <p style={{ color: '#64748b' }}>
          We're having trouble retrieving your payment status. Please try refreshing.
        </p>
        <button
          onClick={refreshPaymentStatus}
          style={{
            marginTop: '16px',
            padding: '12px 32px',
            background: 'linear-gradient(135deg, #1a237e, #283593)',
            color: 'white',
            border: 'none',
            borderRadius: '12px',
            cursor: 'pointer',
            fontWeight: '600'
          }}
        >
          🔄 Refresh Status
        </button>
      </div>
    );
  };

  // ============================================
  // APPLICATION STATUS TAB
  // ============================================
  const renderApplicationStatus = () => {
    // Background refreshes keep showing the data already on screen.
    if (loading && !applicationData) {
      return (
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <div style={{
            width: '40px',
            height: '40px',
            border: '4px solid #e2e8f0',
            borderTop: '4px solid #1a237e',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 20px'
          }} />
          <p style={{ color: '#64748b' }}>Loading application details...</p>
        </div>
      );
    }

    if (!applicationData && applicationError && !applicationError.notFound) {
      return (
        <div style={{
          textAlign: 'center',
          padding: '40px',
          background: 'white',
          borderRadius: '12px',
          border: '1px solid #e2e8f0'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
          <h3 style={{ color: '#1a237e', marginBottom: '8px' }}>Couldn't load your application</h3>
          <p style={{ color: '#64748b' }}>{applicationError.message}</p>
          <button
            onClick={() => fetchApplicationData({ force: true })}
            style={{
              marginTop: '16px',
              padding: '10px 24px',
              background: 'linear-gradient(135deg, #1a237e, #283593)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: '600'
            }}
          >
            🔄 Retry
          </button>
        </div>
      );
    }

    if (!applicationData) {
      return (
        <div style={{
          textAlign: 'center',
          padding: '40px',
          background: 'white',
          borderRadius: '12px',
          border: '1px solid #e2e8f0'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>📋</div>
          <h3 style={{ color: '#1a237e', marginBottom: '8px' }}>No Application Found</h3>
          <p style={{ color: '#64748b' }}>Please start your registration first.</p>
          {!isPaymentCompleteFinal && (
            <button
              onClick={() => setActiveTab('register')}
              style={{
                marginTop: '16px',
                padding: '10px 24px',
                background: 'linear-gradient(135deg, #1a237e, #283593)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: '600'
              }}
            >
              Start Registration
            </button>
          )}
        </div>
      );
    }

    const hasPayment = isPaymentCompleteFinal;

    return (
      <div style={{
        background: 'white',
        borderRadius: '12px',
        border: '1px solid #e2e8f0',
        overflow: 'hidden'
      }}>
        <div style={{
          padding: '20px 24px',
          background: 'linear-gradient(135deg, #1a237e, #283593)',
          color: 'white'
        }}>
          <h3 style={{ margin: 0, fontSize: '18px' }}>📋 Application Details</h3>
          <p style={{ margin: '4px 0 0', opacity: 0.8, fontSize: '14px' }}>
            Registration ID: {applicationData.registrationId || 'N/A'}
          </p>
          <div style={{ marginTop: '8px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {hasPayment ? (
              <span style={{
                display: 'inline-block',
                padding: '2px 14px',
                background: '#22c55e',
                borderRadius: '20px',
                fontSize: '12px',
                fontWeight: 600
              }}>
                ✅ Registration Complete
              </span>
            ) : (
              <span style={{
                display: 'inline-block',
                padding: '2px 14px',
                background: '#f59e0b',
                borderRadius: '20px',
                fontSize: '12px',
                fontWeight: 600
              }}>
                ⏳ Payment Pending
              </span>
            )}
            {applicationData.stepCompletedBasic && (
              <span style={{
                display: 'inline-block',
                padding: '2px 14px',
                background: '#3b82f6',
                borderRadius: '20px',
                fontSize: '12px',
                fontWeight: 600
              }}>
                📋 Details Saved
              </span>
            )}
            {applicationData.stepCompletedDocuments && (
              <span style={{
                display: 'inline-block',
                padding: '2px 14px',
                background: '#8b5cf6',
                borderRadius: '20px',
                fontSize: '12px',
                fontWeight: 600
              }}>
                📎 Documents Uploaded
              </span>
            )}
          </div>
        </div>

        <div style={{ padding: '24px' }}>
          <div className="dash-grid-2col" style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '16px'
          }}>
            <div style={{ padding: '12px', background: '#f8fafc', borderRadius: '8px' }}>
              <span style={{ color: '#64748b', fontSize: '12px', display: 'block' }}>Full Name</span>
              <strong style={{ color: '#1a237e' }}>{applicationData.fullName || applicationData.firstName + ' ' + applicationData.lastName || 'N/A'}</strong>
            </div>
            <div style={{ padding: '12px', background: '#f8fafc', borderRadius: '8px' }}>
              <span style={{ color: '#64748b', fontSize: '12px', display: 'block' }}>Class</span>
              <strong style={{ color: '#1a237e' }}>{applicationData.classLevel || 'N/A'}</strong>
            </div>
            <div style={{ padding: '12px', background: '#f8fafc', borderRadius: '8px' }}>
              <span style={{ color: '#64748b', fontSize: '12px', display: 'block' }}>Gender</span>
              <strong style={{ color: '#1a237e' }}>{applicationData.gender || 'N/A'}</strong>
            </div>
            <div style={{ padding: '12px', background: '#f8fafc', borderRadius: '8px' }}>
              <span style={{ color: '#64748b', fontSize: '12px', display: 'block' }}>Date of Birth</span>
              <strong style={{ color: '#1a237e' }}>{formatDate(applicationData.dob)}</strong>
            </div>
          </div>

          <div style={{
            marginTop: '20px',
            padding: '16px',
            background: hasPayment ? '#f0fdf4' : '#fef3c7',
            borderRadius: '8px',
            border: hasPayment ? '1px solid #bbf7d0' : '1px solid #fcd34d',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            justifyContent: 'space-between',
            flexWrap: 'wrap'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '20px' }}>{hasPayment ? '✅' : '⏳'}</span>
              <div>
                <strong style={{ color: hasPayment ? '#166534' : '#92400e' }}>
                  Application Status
                </strong>
                <p style={{ margin: '4px 0 0', color: hasPayment ? '#15803d' : '#78350f', fontSize: '14px' }}>
                  {hasPayment ? '✅ Registration Complete' :
                   applicationData.stepCompletedDocuments ? '📎 Documents Uploaded - Pending Payment' :
                   applicationData.stepCompletedBasic ? '📋 Personal Details Saved - Upload Documents' :
                   '🆕 Registration Started - Complete Details'}
                </p>
                {!hasPayment && paymentData && (
                  <p style={{ margin: '2px 0 0', color: '#78350f', fontSize: '12px' }}>
                    Payment Status: {paymentData.paymentStatus || 'PENDING'}
                  </p>
                )}
              </div>
            </div>
            {!hasPayment && (
              <button
                onClick={() => setActiveTab('register')}
                style={{
                  padding: '8px 20px',
                  background: 'linear-gradient(135deg, #1a237e, #283593)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '14px'
                }}
              >
                Continue Registration
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  // ============================================
  // APPLICATION + PAYMENT STATUS (merged single page)
  // ============================================
  const renderApplicationAndPaymentStatus = () => {
    const hasPayment = isPaymentCompleteFinal;

    return (
      <div style={{ maxWidth: '1180px', margin: '0 auto', paddingBottom: '32px' }}>
        {/* Top Royal Blue Banner */}
        <div className="dashboard-banner-card" style={{
          background: 'linear-gradient(90deg, #024fd0 0%, #0c5ce3 55%, #0d63f0 100%)',
          borderRadius: '16px',
          padding: '24px 32px',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '20px',
          boxShadow: '0 8px 24px rgba(2, 79, 208, 0.22)',
          marginBottom: '24px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              background: 'rgba(255, 255, 255, 0.18)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '22px',
              color: '#ffffff',
              flexShrink: 0
            }}>
              <i className="fas fa-file-invoice" />
            </div>
            <div>
              <h1 style={{ fontSize: '26px', fontWeight: 800, margin: '0 0 4px', color: '#ffffff' }}>
                Application & Payment Status
              </h1>
              <p style={{ margin: 0, color: 'rgba(255, 255, 255, 0.9)', fontSize: '13.5px' }}>
                Verified candidate information and official payment transaction details.
              </p>
            </div>
          </div>

          <div style={{
            background: 'rgba(255, 255, 255, 0.18)',
            border: '1px solid rgba(255, 255, 255, 0.3)',
            borderRadius: '999px',
            padding: '8px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '13.5px',
            fontWeight: 700
          }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: hasPayment ? '#4ade80' : '#facc15' }} />
            {hasPayment ? 'Payment Confirmed' : 'Payment Pending'}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {renderApplicationStatus()}
          {renderPaymentStatus()}
        </div>
      </div>
    );
  };

  // ============================================
  // PROFILE TAB
  // ============================================
  const renderProfile = () => {
    const studentName = applicationData?.fullName || 
                        (applicationData?.firstName ? `${applicationData.firstName} ${applicationData.lastName || ''}`.trim() : null) || 
                        userData.name || 
                        sessionStorage.getItem('studentName') || 
                        'Student';
    const regId = applicationData?.registrationId || 
                  userData.registrationId || 
                  sessionStorage.getItem('registrationId') || 
                  'Not provided';
    const dob = (applicationData?.dateOfBirth || applicationData?.dob)
      ? formatDate(applicationData.dateOfBirth || applicationData.dob)
      : 'Not provided';
    const gender = applicationData?.gender || 'Not provided';
    const email = applicationData?.email || 
                  (userData.email && !userData.email.includes('srilakshmi') ? userData.email : null) || 
                  (sessionStorage.getItem('studentEmail') && !sessionStorage.getItem('studentEmail').includes('srilakshmi') ? sessionStorage.getItem('studentEmail') : null) || 
                  'Not provided';
    const mobile = applicationData?.mobile || 
                   (userData.mobile && userData.mobile !== '7778833287' ? userData.mobile : null) || 
                   (sessionStorage.getItem('studentMobile') && sessionStorage.getItem('studentMobile') !== '7778833287' ? sessionStorage.getItem('studentMobile') : null) || 
                   'Not provided';
    const studentClass = applicationData?.studentClass || 
                         applicationData?.classLevel || 
                         applicationData?.class || 
                         sessionStorage.getItem('studentClass') || 
                         'Not provided';
    const school = applicationData?.schoolName || 
                   sessionStorage.getItem('schoolName') || 
                   'Not provided';
    const schoolType = applicationData?.schoolType || 'Not provided';
    const medium = applicationData?.medium || 'Not provided';
    const parentName = applicationData?.parentName || applicationData?.fatherName || 'Not provided';
    const aadhaarNumber = applicationData?.aadhaarNumber 
      ? `XXXX-XXXX-${applicationData.aadhaarNumber.slice(-4)}`
      : (sessionStorage.getItem('aadhaarNumber') ? `XXXX-XXXX-${sessionStorage.getItem('aadhaarNumber').slice(-4)}` : 'Not provided');

    return (
      <div style={{ maxWidth: '1180px', margin: '0 auto', paddingBottom: '32px' }}>
        {/* Welcome Banner */}
        <div className="dashboard-banner-card" style={{
          background: 'linear-gradient(90deg, #024fd0 0%, #0c5ce3 55%, #0d63f0 100%)',
          borderRadius: '16px',
          padding: '24px 32px',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '24px',
          boxShadow: '0 8px 24px rgba(2, 79, 208, 0.22)',
          marginBottom: '24px',
          position: 'relative',
          overflow: 'hidden'
        }}>
          {/* Left Side: Photo + Student Name & Welcome message */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '22px' }}>
            <div style={{
              width: '94px',
              height: '94px',
              borderRadius: '50%',
              border: '4px solid rgba(255, 255, 255, 0.45)',
              overflow: 'hidden',
              flexShrink: 0,
              background: '#ffffff',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
            }}>
              {avatarPhotoSrc && !profilePhotoLoadFailed ? (
                <img
                  src={avatarPhotoSrc}
                  alt="Student Profile"
                  onError={() => setProfilePhotoLoadFailed(true)}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <div style={{
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'linear-gradient(135deg, #1e3a8a, #3b82f6)',
                  color: '#ffffff',
                  fontSize: '36px',
                  fontWeight: 700
                }}>
                  {studentName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>

            <div>
              <div style={{ color: 'rgba(255, 255, 255, 0.9)', fontSize: '13.5px', fontWeight: 500, marginBottom: '4px' }}>
                Welcome Back,
              </div>
              <h1 style={{
                fontSize: '24px',
                fontWeight: 800,
                color: '#ffffff',
                margin: '0 0 6px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                {studentName} 👋
              </h1>
              <p style={{ margin: 0, color: 'rgba(255, 255, 255, 0.85)', fontSize: '13px', fontWeight: 400 }}>
                View and manage your registered profile information here.
              </p>
            </div>
          </div>

          {/* Center / Right: Frosted Card + Graduation Cap & Books Illustration */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
            {/* Frosted GTST+ Info Card */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.92)',
              backdropFilter: 'blur(10px)',
              borderRadius: '14px',
              padding: '14px 20px',
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              boxShadow: '0 4px 16px rgba(0,0,0,0.08)'
            }}>
              <div style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                background: '#e0edff',
                color: '#1d68ed',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '20px',
                flexShrink: 0
              }}>
                <i className="fas fa-graduation-cap" />
              </div>
              <div>
                <div style={{ fontSize: '15px', fontWeight: 800, color: '#0b1a33' }}>
                  GTST<span style={{ color: '#2563eb' }}>+</span>
                </div>
                <div style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569' }}>
                  Scholarship Exam 2026
                </div>
                <div style={{ fontSize: '9.5px', color: '#64748b', fontStyle: 'italic', marginTop: '2px' }}>
                  Your Talent. Our Support. A Brighter Future.
                </div>
              </div>
            </div>

            {/* Graduation Cap & Books Illustration with Green Leaves */}
            <div className="banner-illustration-box" style={{ width: '130px', height: '88px', position: 'relative', flexShrink: 0 }}>
              <svg viewBox="0 0 140 95" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%' }}>
                {/* Green Leaves Framing */}
                <path d="M10 65c-4-14 8-22 18-18-4 12-10 16-18 18z" fill="#34d399" opacity="0.85" />
                <path d="M125 55c8-12 20-10 18 5-10 8-16 0-18-5z" fill="#34d399" opacity="0.85" />
                <path d="M120 72c10-8 18-2 16 10-8 6-14-2-16-10z" fill="#10b981" opacity="0.8" />
                {/* Stack of books */}
                {/* Bottom Book (Cyan/Teal) */}
                <rect x="25" y="72" width="78" height="12" rx="3" fill="#06b6d4" />
                <rect x="30" y="74" width="70" height="8" rx="2" fill="#ffffff" />
                {/* Middle Book (Pink/Rose) */}
                <rect x="28" y="58" width="74" height="12" rx="3" fill="#ec4899" />
                <rect x="33" y="60" width="66" height="8" rx="2" fill="#ffffff" />
                {/* Graduation Cap (Mortarboard) */}
                <path d="M64 22L28 36l36 14 36-14-36-14z" fill="#1d4ed8" />
                <path d="M64 24L32 36l32 12 32-12-32-12z" fill="#2563eb" />
                <path d="M46 41v14c0 6 8 10 18 10s18-4 18-10V41" fill="#1e40af" />
                {/* Tassel Button and Golden Tassel */}
                <circle cx="64" cy="36" r="3" fill="#fbbf24" />
                <path d="M64 36c-10 6-22 16-24 28" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
                <rect x="37" y="64" width="6" height="10" rx="1" fill="#f59e0b" />
              </svg>
            </div>
          </div>
        </div>

        {/* Personal Information White Card */}
        <div className="dashboard-content-card" style={{
          background: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          padding: '28px 32px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
        }}>
          {/* Card Header: Badge + Title + Subtitle + Edit Profile Button */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '24px',
            flexWrap: 'wrap',
            gap: '16px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div style={{
                width: '46px',
                height: '46px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #60a5fa 0%, #2563eb 100%)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '20px',
                boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)',
                flexShrink: 0
              }}>
                <i className="fas fa-id-badge" />
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#0f172a' }}>
                  Personal Information
                </h2>
                <p style={{ margin: '3px 0 0', color: '#64748b', fontSize: '13px' }}>
                  Your registered details for GTST+ Scholarship Examination
                </p>
              </div>
            </div>

            {/* Edit Profile Button */}
            <button
              type="button"
              onClick={() => setActiveTab('register')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 18px',
                background: '#e0edff',
                color: '#2563eb',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 600,
                fontSize: '13px',
                cursor: 'pointer',
                transition: 'background 0.2s ease'
              }}
            >
              <i className="fas fa-pen" style={{ fontSize: '11.5px' }} /> Edit Profile
            </button>
          </div>

          {/* Cards Grid: 2 columns for rows 1-3, 3 columns for row 4 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Row 1: Full Name & Registration ID */}
            <div className="profile-info-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
              {/* Full Name */}
              <div style={{
                background: '#f0f7ff',
                borderRadius: '12px',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                border: '1px solid #e0f2fe'
              }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  background: '#e0edff',
                  color: '#2563eb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '17px',
                  flexShrink: 0
                }}>
                  <i className="fas fa-user" />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 500, marginBottom: '2px' }}>Full Name</div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {studentName}
                  </div>
                </div>
              </div>

              {/* Registration ID */}
              <div style={{
                background: '#fff7ed',
                borderRadius: '12px',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                border: '1px solid #ffedd5'
              }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  background: '#ffedd5',
                  color: '#ea580c',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '17px',
                  flexShrink: 0
                }}>
                  <i className="far fa-id-card" />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 500, marginBottom: '2px' }}>Registration ID</div>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a', letterSpacing: '0.2px' }}>
                    {regId}
                  </div>
                </div>
              </div>
            </div>

            {/* Row 2: Date of Birth & Gender */}
            <div className="profile-info-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
              {/* Date of Birth */}
              <div style={{
                background: '#f0fdf4',
                borderRadius: '12px',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                border: '1px solid #dcfce7'
              }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  background: '#dcfce7',
                  color: '#16a34a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '17px',
                  flexShrink: 0
                }}>
                  <i className="far fa-calendar-alt" />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 500, marginBottom: '2px' }}>Date of Birth</div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>
                    {dob}
                  </div>
                </div>
              </div>

              {/* Gender */}
              <div style={{
                background: '#f5f3ff',
                borderRadius: '12px',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                border: '1px solid #ede9fe'
              }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  background: '#ede9fe',
                  color: '#7c3aed',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '17px',
                  flexShrink: 0
                }}>
                  <i className="fas fa-venus-mars" />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 500, marginBottom: '2px' }}>Gender</div>
                  <div style={{
                    fontSize: '14px',
                    fontWeight: gender === 'Not provided' ? 500 : 700,
                    color: gender === 'Not provided' ? '#94a3b8' : '#0f172a',
                    fontStyle: gender === 'Not provided' ? 'italic' : 'normal'
                  }}>
                    {gender}
                  </div>
                </div>
              </div>
            </div>

            {/* Row 3: Email & Mobile */}
            <div className="profile-info-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
              {/* Email */}
              <div style={{
                background: '#fdf2f8',
                borderRadius: '12px',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                border: '1px solid #fce7f3'
              }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  background: '#fce7f3',
                  color: '#db2777',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '17px',
                  flexShrink: 0
                }}>
                  <i className="far fa-envelope" />
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 500, marginBottom: '2px' }}>Email</div>
                  <div style={{
                    fontSize: '14px',
                    fontWeight: email === 'Not provided' ? 500 : 700,
                    color: email === 'Not provided' ? '#94a3b8' : '#0f172a',
                    fontStyle: email === 'Not provided' ? 'italic' : 'normal',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>
                    {email}
                  </div>
                </div>
              </div>

              {/* Mobile */}
              <div style={{
                background: '#f0f9ff',
                borderRadius: '12px',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                border: '1px solid #e0f2fe'
              }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  background: '#e0f2fe',
                  color: '#0284c7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '17px',
                  flexShrink: 0
                }}>
                  <i className="fas fa-mobile-alt" />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 500, marginBottom: '2px' }}>Mobile</div>
                  <div style={{
                    fontSize: '14px',
                    fontWeight: mobile === 'Not provided' ? 500 : 700,
                    color: mobile === 'Not provided' ? '#94a3b8' : '#0f172a',
                    fontStyle: mobile === 'Not provided' ? 'italic' : 'normal'
                  }}>
                    {mobile}
                  </div>
                </div>
              </div>
            </div>

            {/* Row 4: Class, School, School Type (3 columns) */}
            <div className="profile-info-grid" style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '16px'
            }}>
              {/* Class */}
              <div style={{
                background: '#f5f3ff',
                borderRadius: '12px',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                border: '1px solid #ede9fe'
              }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  background: '#ede9fe',
                  color: '#6366f1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '17px',
                  flexShrink: 0
                }}>
                  <i className="fas fa-graduation-cap" />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 500, marginBottom: '2px' }}>Class</div>
                  <div style={{
                    fontSize: '14px',
                    fontWeight: studentClass === 'Not provided' ? 500 : 700,
                    color: studentClass === 'Not provided' ? '#94a3b8' : '#0f172a',
                    fontStyle: studentClass === 'Not provided' ? 'italic' : 'normal'
                  }}>
                    {studentClass}
                  </div>
                </div>
              </div>

              {/* School */}
              <div style={{
                background: '#ecfdf5',
                borderRadius: '12px',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                border: '1px solid #d1fae5'
              }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  background: '#d1fae5',
                  color: '#059669',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '17px',
                  flexShrink: 0
                }}>
                  <i className="fas fa-school" />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 500, marginBottom: '2px' }}>School</div>
                  <div style={{
                    fontSize: '14px',
                    fontWeight: school === 'Not provided' ? 500 : 700,
                    color: school === 'Not provided' ? '#94a3b8' : '#0f172a',
                    fontStyle: school === 'Not provided' ? 'italic' : 'normal',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>
                    {school}
                  </div>
                </div>
              </div>

              {/* School Type */}
              <div style={{
                background: '#fffbeb',
                borderRadius: '12px',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                border: '1px solid #fef3c7'
              }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  background: '#fef3c7',
                  color: '#d97706',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '17px',
                  flexShrink: 0
                }}>
                  <i className="fas fa-building" />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 500, marginBottom: '2px' }}>School Type</div>
                  <div style={{
                    fontSize: '14px',
                    fontWeight: schoolType === 'Not provided' ? 500 : 700,
                    color: schoolType === 'Not provided' ? '#94a3b8' : '#0f172a',
                    fontStyle: schoolType === 'Not provided' ? 'italic' : 'normal'
                  }}>
                    {schoolType}
                  </div>
                </div>
              </div>
            </div>

            {/* Row 5: Medium, Father / Parent Name, Aadhaar Number (Dynamic values from registration) */}
            <div className="profile-info-grid" style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '16px'
            }}>
              {/* Medium */}
              <div style={{
                background: '#ecfeff',
                borderRadius: '12px',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                border: '1px solid #cffafe'
              }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  background: '#cffafe',
                  color: '#0891b2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '17px',
                  flexShrink: 0
                }}>
                  <i className="fas fa-language" />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 500, marginBottom: '2px' }}>Medium</div>
                  <div style={{
                    fontSize: '14px',
                    fontWeight: medium === 'Not provided' ? 500 : 700,
                    color: medium === 'Not provided' ? '#94a3b8' : '#0f172a',
                    fontStyle: medium === 'Not provided' ? 'italic' : 'normal'
                  }}>
                    {medium}
                  </div>
                </div>
              </div>

              {/* Father / Parent Name */}
              <div style={{
                background: '#faf5ff',
                borderRadius: '12px',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                border: '1px solid #f3e8ff'
              }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  background: '#f3e8ff',
                  color: '#9333ea',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '17px',
                  flexShrink: 0
                }}>
                  <i className="fas fa-user-friends" />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 500, marginBottom: '2px' }}>Father / Parent Name</div>
                  <div style={{
                    fontSize: '14px',
                    fontWeight: parentName === 'Not provided' ? 500 : 700,
                    color: parentName === 'Not provided' ? '#94a3b8' : '#0f172a',
                    fontStyle: parentName === 'Not provided' ? 'italic' : 'normal',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>
                    {parentName}
                  </div>
                </div>
              </div>

              {/* Aadhaar Number */}
              <div style={{
                background: '#f0fdf4',
                borderRadius: '12px',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                border: '1px solid #dcfce7'
              }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  background: '#dcfce7',
                  color: '#16a34a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '17px',
                  flexShrink: 0
                }}>
                  <i className="fas fa-shield-alt" />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 500, marginBottom: '2px' }}>Aadhaar Number</div>
                  <div style={{
                    fontSize: '14px',
                    fontWeight: aadhaarNumber === 'Not provided' ? 500 : 700,
                    color: aadhaarNumber === 'Not provided' ? '#94a3b8' : '#0f172a',
                    fontStyle: aadhaarNumber === 'Not provided' ? 'italic' : 'normal'
                  }}>
                    {aadhaarNumber}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Helper renderers for additional sidebar tabs
  // Helper renderers for additional sidebar tabs
  const renderExamScheduleTab = () => {
    const rawClass = applicationData?.studentClass || applicationData?.classLevel || sessionStorage.getItem('studentClass') || '';
    const studentSlot = getStudentExamSlot(rawClass);

    return (
      <div style={{ maxWidth: '1180px', margin: '0 auto', paddingBottom: '32px' }}>
        {/* Top Royal Blue Banner */}
        <div className="dashboard-banner-card" style={{
          background: 'linear-gradient(90deg, #024fd0 0%, #0c5ce3 55%, #0d63f0 100%)',
          borderRadius: '16px',
          padding: '24px 32px',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '20px',
          boxShadow: '0 8px 24px rgba(2, 79, 208, 0.22)',
          marginBottom: '24px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              background: 'rgba(255, 255, 255, 0.18)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '22px',
              color: '#ffffff',
              flexShrink: 0
            }}>
              <i className="far fa-calendar-alt" />
            </div>
            <div>
              <h1 style={{ fontSize: '26px', fontWeight: 800, margin: '0 0 4px', color: '#ffffff' }}>
                GTST+ Final Exam Timetable
              </h1>
              <p style={{ margin: 0, color: 'rgba(255, 255, 255, 0.9)', fontSize: '13.5px' }}>
                Official class-wise session timetable, examination timings, and guidelines for 20 December 2026.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <div style={{
              background: 'rgba(255, 255, 255, 0.18)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              borderRadius: '999px',
              padding: '8px 20px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '13.5px',
              fontWeight: 700
            }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#4ade80' }} />
              Sunday, 20 Dec 2026
            </div>
          </div>
        </div>

        {/* Personalized Student Exam Slot Highlight Banner (if class matches) */}
        {studentSlot.match && (
          <div style={{
            background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
            border: '1.5px solid #6ee7b7',
            borderRadius: '16px',
            padding: '18px 24px',
            marginBottom: '24px',
            boxShadow: '0 4px 16px rgba(16, 185, 129, 0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div style={{
                width: '46px',
                height: '46px',
                borderRadius: '50%',
                background: '#059669',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '22px',
                flexShrink: 0
              }}>
                🎯
              </div>
              <div>
                <div style={{ fontSize: '12px', fontWeight: 800, color: '#047857', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  YOUR ALLOTTED EXAM SLOT ({studentSlot.class})
                </div>
                <div style={{ fontSize: '18px', fontWeight: 800, color: '#064e3b', marginTop: '2px' }}>
                  {studentSlot.time} &bull; {studentSlot.session}
                </div>
                <div style={{ fontSize: '13px', color: '#047857', marginTop: '3px' }}>
                  Please login by <strong>{studentSlot.checkin}</strong> (at least 10 minutes prior to exam start).
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('onlineexam')}
              style={{
                background: '#059669',
                color: '#ffffff',
                border: 'none',
                padding: '10px 22px',
                borderRadius: '10px',
                fontWeight: 700,
                fontSize: '13.5px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 12px rgba(5, 150, 105, 0.3)',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#047857'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = '#059669'; e.currentTarget.style.transform = 'translateY(0)'; }}
            >
              <i className="fas fa-desktop" />
              <span>Go to Exam Portal</span>
            </button>
          </div>
        )}

        {/* Visual Timetable Poster Container */}
        <div style={{
          background: '#ffffff',
          borderRadius: '18px',
          border: '1.5px solid #e2e8f0',
          overflow: 'hidden',
          marginBottom: '26px',
          boxShadow: '0 8px 30px rgba(15, 23, 42, 0.06)'
        }}>
          <div style={{
            padding: '16px 24px',
            background: 'linear-gradient(90deg, #07173e 0%, #0c2356 100%)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '18px' }}>📋</span>
              <span style={{ fontWeight: 800, fontSize: '15px', letterSpacing: '0.3px' }}>
                Official Graphic Timetable — GTST+ Final Exam
              </span>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShowTimetableImageModal(true)}
                style={{
                  background: 'rgba(255, 255, 255, 0.15)',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  color: '#ffffff',
                  padding: '5px 14px',
                  borderRadius: '20px',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <i className="fas fa-search-plus" style={{ fontSize: '11px' }} />
                <span>Expand Poster</span>
              </button>
              <a
                href="/mock2_exam_timetable.jpg"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  background: '#2563eb',
                  color: '#ffffff',
                  padding: '5px 14px',
                  borderRadius: '20px',
                  fontSize: '12px',
                  fontWeight: 700,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <i className="fas fa-external-link-alt" style={{ fontSize: '11px' }} />
                <span>Full Image</span>
              </a>
            </div>
          </div>

          <div
            onClick={() => setShowTimetableImageModal(true)}
            style={{
              padding: '16px',
              background: '#040d21',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              cursor: 'pointer'
            }}
            title="Click to expand timetable poster"
          >
            <img
              src="/mock2_exam_timetable.jpg"
              alt="GTST+ Final Exam Timetable - Sunday, 20 December 2026"
              style={{
                width: '100%',
                maxWidth: '960px',
                height: 'auto',
                borderRadius: '12px',
                boxShadow: '0 6px 20px rgba(0, 0, 0, 0.45)',
                display: 'block'
              }}
            />
          </div>
        </div>

        {/* Morning & Afternoon Session Class-wise Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '20px',
          marginBottom: '26px'
        }}>
          {/* Morning Session Card */}
          <div style={{
            background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
            borderRadius: '16px',
            border: '1.5px solid #93c5fd',
            padding: '24px',
            boxShadow: '0 4px 16px rgba(37, 99, 235, 0.08)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '24px' }}>☀️</span>
                <div>
                  <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#1e3a8a' }}>Morning Session</h3>
                  <div style={{ fontSize: '12px', color: '#2563eb', fontWeight: 600 }}>Duration: 1 Hour (60 Min)</div>
                </div>
              </div>
              <span style={{ background: '#2563eb', color: '#ffffff', fontSize: '11px', fontWeight: 800, padding: '3px 10px', borderRadius: '12px' }}>
                CLASSES 6 &amp; 7
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* 6th Class */}
              <div style={{
                background: '#ffffff',
                borderRadius: '12px',
                padding: '14px 16px',
                border: '1px solid #bfdbfe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                boxShadow: '0 2px 6px rgba(0, 0, 0, 0.03)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#dbeafe', color: '#1d4ed8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '14px' }}>
                    6th
                  </div>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>6th Class</div>
                    <div style={{ fontSize: '11.5px', color: '#64748b' }}>Check-in: 09:50 AM IST</div>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '14.5px', fontWeight: 800, color: '#1d4ed8' }}>10:00 AM – 11:00 AM</div>
                  <div style={{ fontSize: '11px', color: '#059669', fontWeight: 700 }}>60 Questions (60 Min)</div>
                </div>
              </div>

              {/* 7th Class */}
              <div style={{
                background: '#ffffff',
                borderRadius: '12px',
                padding: '14px 16px',
                border: '1px solid #bfdbfe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                boxShadow: '0 2px 6px rgba(0, 0, 0, 0.03)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#dbeafe', color: '#1d4ed8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '14px' }}>
                    7th
                  </div>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>7th Class</div>
                    <div style={{ fontSize: '11.5px', color: '#64748b' }}>Check-in: 11:50 AM IST</div>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '14.5px', fontWeight: 800, color: '#1d4ed8' }}>12:00 PM – 01:00 PM</div>
                  <div style={{ fontSize: '11px', color: '#059669', fontWeight: 700 }}>60 Questions (60 Min)</div>
                </div>
              </div>
            </div>
          </div>

          {/* Afternoon Session Card */}
          <div style={{
            background: 'linear-gradient(135deg, #faf5ff 0%, #f3e8ff 100%)',
            borderRadius: '16px',
            border: '1.5px solid #d8b4fe',
            padding: '24px',
            boxShadow: '0 4px 16px rgba(147, 51, 234, 0.08)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '24px' }}>🌤️</span>
                <div>
                  <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#581c87' }}>Afternoon Session</h3>
                  <div style={{ fontSize: '12px', color: '#7e22ce', fontWeight: 600 }}>Duration: 1 Hour (60 Min)</div>
                </div>
              </div>
              <span style={{ background: '#7e22ce', color: '#ffffff', fontSize: '11px', fontWeight: 800, padding: '3px 10px', borderRadius: '12px' }}>
                CLASSES 8 &amp; 9
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* 8th Class */}
              <div style={{
                background: '#ffffff',
                borderRadius: '12px',
                padding: '14px 16px',
                border: '1px solid #e9d5ff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                boxShadow: '0 2px 6px rgba(0, 0, 0, 0.03)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#f3e8ff', color: '#6b21a8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '14px' }}>
                    8th
                  </div>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>8th Class</div>
                    <div style={{ fontSize: '11.5px', color: '#64748b' }}>Check-in: 01:50 PM IST</div>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '14.5px', fontWeight: 800, color: '#6b21a8' }}>02:00 PM – 03:00 PM</div>
                  <div style={{ fontSize: '11px', color: '#059669', fontWeight: 700 }}>60 Questions (60 Min)</div>
                </div>
              </div>

              {/* 9th Class */}
              <div style={{
                background: '#ffffff',
                borderRadius: '12px',
                padding: '14px 16px',
                border: '1px solid #e9d5ff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                boxShadow: '0 2px 6px rgba(0, 0, 0, 0.03)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#f3e8ff', color: '#6b21a8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '14px' }}>
                    9th
                  </div>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>9th Class</div>
                    <div style={{ fontSize: '11.5px', color: '#64748b' }}>Check-in: 03:50 PM IST</div>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '14.5px', fontWeight: 800, color: '#6b21a8' }}>04:00 PM – 05:00 PM</div>
                  <div style={{ fontSize: '11px', color: '#059669', fontWeight: 700 }}>60 Questions (60 Min)</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Important Instructions Card */}
        <div style={{
          background: '#ffffff',
          borderRadius: '16px',
          border: '1.5px solid #fed7aa',
          padding: '24px 28px',
          boxShadow: '0 4px 16px rgba(234, 88, 12, 0.06)',
          marginBottom: '26px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <span style={{ fontSize: '24px' }}>📢</span>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#9a3412' }}>
              Important Exam Instructions
            </h3>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <i className="fas fa-check-circle" style={{ color: '#16a34a', marginTop: '3px' }} />
              <div style={{ fontSize: '13.5px', color: '#334155', lineHeight: 1.5 }}>
                GTST+ Final Exam will be conducted on <strong>SUNDAY, 20 DECEMBER 2026</strong> for Classes 6th, 7th, 8th and 9th.
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <i className="fas fa-check-circle" style={{ color: '#16a34a', marginTop: '3px' }} />
              <div style={{ fontSize: '13.5px', color: '#334155', lineHeight: 1.5 }}>
                Each class exam duration is <strong>1 hour (60 minutes)</strong> with 60 questions (15 Questions each for English, Reasoning, Science, Maths).
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <i className="fas fa-check-circle" style={{ color: '#16a34a', marginTop: '3px' }} />
              <div style={{ fontSize: '13.5px', color: '#334155', lineHeight: 1.5 }}>
                Login at least <strong>10 minutes before</strong> your scheduled exam time to complete webcam and proctoring verification.
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <i className="fas fa-check-circle" style={{ color: '#16a34a', marginTop: '3px' }} />
              <div style={{ fontSize: '13.5px', color: '#334155', lineHeight: 1.5 }}>
                Dedicated helpline numbers are provided at the bottom of the exam screen to assist you instantly with any login or submission query.
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Navigation Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
          <button
            type="button"
            onClick={() => setActiveTab('examresult')}
            style={{
              background: '#f1f5f9',
              color: '#334155',
              border: '1px solid #cbd5e1',
              padding: '10px 20px',
              borderRadius: '10px',
              fontWeight: 700,
              fontSize: '13.5px',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <i className="fas fa-chart-bar" />
            <span>Check Mock 1 Results</span>
          </button>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setActiveTab('hallticket')}
              style={{
                background: '#ffffff',
                color: '#2563eb',
                border: '1.5px solid #2563eb',
                padding: '10px 20px',
                borderRadius: '10px',
                fontWeight: 700,
                fontSize: '13.5px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <i className="fas fa-id-card" />
              <span>Download Hall Ticket</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('onlineexam')}
              style={{
                background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                color: '#ffffff',
                border: 'none',
                padding: '10px 24px',
                borderRadius: '10px',
                fontWeight: 800,
                fontSize: '13.5px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 14px rgba(37, 99, 235, 0.35)'
              }}
            >
              <i className="fas fa-desktop" />
              <span>Launch Final Exam</span>
              <i className="fas fa-arrow-right" style={{ fontSize: '11px' }} />
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderCertificateTab = () => (
    <div style={{ maxWidth: '1180px', margin: '0 auto', paddingBottom: '32px' }}>
      {/* Top Royal Blue Banner */}
      <div className="dashboard-banner-card" style={{
        background: 'linear-gradient(90deg, #024fd0 0%, #0c5ce3 55%, #0d63f0 100%)',
        borderRadius: '16px',
        padding: '24px 32px',
        color: '#ffffff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '20px',
        boxShadow: '0 8px 24px rgba(2, 79, 208, 0.22)',
        marginBottom: '24px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            background: 'rgba(255, 255, 255, 0.18)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(255, 255, 255, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '22px',
            color: '#ffffff',
            flexShrink: 0
          }}>
            <i className="fas fa-award" />
          </div>
          <div>
            <h1 style={{ fontSize: '26px', fontWeight: 800, margin: '0 0 4px', color: '#ffffff' }}>
              Certificate of Participation & Merit
            </h1>
            <p style={{ margin: 0, color: 'rgba(255, 255, 255, 0.9)', fontSize: '13.5px' }}>
              Official digital certificates for GTST+ Scholarship Examination 2026.
            </p>
          </div>
        </div>

        <div style={{
          background: 'rgba(255, 255, 255, 0.18)',
          border: '1px solid rgba(255, 255, 255, 0.3)',
          borderRadius: '999px',
          padding: '8px 20px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontSize: '13.5px',
          fontWeight: 700
        }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#facc15' }} />
          Post Exam Release
        </div>
      </div>

      <div className="dashboard-content-card" style={{
        background: '#ffffff',
        borderRadius: '16px',
        border: '1px solid #e2e8f0',
        padding: '56px 32px',
        textAlign: 'center',
        boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
      }}>
        <div style={{
          width: '72px',
          height: '72px',
          borderRadius: '50%',
          background: '#fef3c7',
          color: '#d97706',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '32px',
          margin: '0 auto 20px'
        }}>
          <i className="fas fa-award" />
        </div>
        <h2 style={{ fontSize: '24px', fontWeight: 800, color: '#0f172a', margin: '0 0 10px' }}>
          Certificate Verification & Issuance
        </h2>
        <p style={{ color: '#64748b', fontSize: '15px', maxWidth: '560px', margin: '0 auto 24px', lineHeight: 1.6 }}>
          Official verifiable digital certificates with unique credential IDs will be generated and made available for instant download once exam results are published.
        </p>
        <button
          type="button"
          onClick={() => setActiveTab('onlineexam')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 28px',
            background: '#2563eb',
            color: '#ffffff',
            border: 'none',
            borderRadius: '10px',
            fontWeight: 600,
            fontSize: '14px',
            cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(37, 99, 235, 0.25)'
          }}
        >
          <i className="fas fa-laptop" /> Go to Online Exam Tab
        </button>
      </div>
    </div>
  );

  const renderNotificationsTab = () => (
    <div style={{ maxWidth: '1180px', margin: '0 auto', paddingBottom: '32px' }}>
      {/* Top Royal Blue Banner */}
      <div className="dashboard-banner-card" style={{
        background: 'linear-gradient(90deg, #024fd0 0%, #0c5ce3 55%, #0d63f0 100%)',
        borderRadius: '16px',
        padding: '24px 32px',
        color: '#ffffff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '20px',
        boxShadow: '0 8px 24px rgba(2, 79, 208, 0.22)',
        marginBottom: '24px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            background: 'rgba(255, 255, 255, 0.18)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(255, 255, 255, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '22px',
            color: '#ffffff',
            flexShrink: 0
          }}>
            <i className="fas fa-bell" />
          </div>
          <div>
            <h1 style={{ fontSize: '26px', fontWeight: 800, margin: '0 0 4px', color: '#ffffff' }}>
              Notifications & Alerts
            </h1>
            <p style={{ margin: 0, color: 'rgba(255, 255, 255, 0.9)', fontSize: '13.5px' }}>
              Real-time updates, notices, and exam alerts from Give Laurels Foundation.
            </p>
          </div>
        </div>

        <div style={{
          background: 'rgba(255, 255, 255, 0.18)',
          border: '1px solid rgba(255, 255, 255, 0.3)',
          borderRadius: '999px',
          padding: '8px 20px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontSize: '13.5px',
          fontWeight: 700
        }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#4ade80' }} />
          All Clear
        </div>
      </div>

      <div className="dashboard-content-card" style={{
        background: '#ffffff',
        borderRadius: '16px',
        border: '1px solid #e2e8f0',
        padding: '32px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '24px' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            background: '#e0edff',
            color: '#2563eb',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '20px'
          }}>
            <i className="fas fa-bullhorn" />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: '#0f172a' }}>Latest Announcements</h2>
            <p style={{ margin: '3px 0 0', color: '#64748b', fontSize: '13px' }}>Official communications for registered candidates</p>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Notification 1: Results Released */}
          <div style={{ padding: '20px 22px', background: '#f0fdf4', borderRadius: '12px', border: '1.5px solid #bbf7d0', boxShadow: '0 2px 8px rgba(34, 197, 94, 0.08)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ background: '#22c55e', color: '#ffffff', fontSize: '11px', fontWeight: 800, padding: '3px 8px', borderRadius: '6px', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                  NEW · RESULTS LIVE
                </span>
                <span style={{ fontWeight: 800, color: '#14532d', fontSize: '16px' }}>
                  GTST Mock Exam 1 — Results Officially Released
                </span>
              </div>
              <span style={{ fontSize: '12px', color: '#16a34a', fontWeight: 700 }}>Today · Official</span>
            </div>
            <div style={{ color: '#166534', fontSize: '13.5px', lineHeight: 1.5, marginBottom: '14px' }}>
              The evaluation for GTST Mock Exam 1 is officially completed! You can now review your aggregate score, 4-subject breakdown (English, Science, Mathematics, Reasoning), attempted vs unattempted question count, AI proctoring violations report, and question mistake review.
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('examresult')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 18px',
                borderRadius: '8px',
                background: '#16a34a',
                color: '#ffffff',
                border: 'none',
                fontWeight: 700,
                fontSize: '13px',
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(22, 163, 74, 0.25)'
              }}
            >
              <i className="fas fa-chart-bar" /> Check Your Results & Mistakes
            </button>
          </div>

          {/* Notification 2: Final Exam on Dec 20 */}
          <div style={{ padding: '20px 22px', background: '#f0f7ff', borderRadius: '12px', border: '1.5px solid #bfdbfe', boxShadow: '0 2px 8px rgba(37, 99, 235, 0.08)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ background: '#2563eb', color: '#ffffff', fontSize: '11px', fontWeight: 800, padding: '3px 8px', borderRadius: '6px', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                  UPCOMING EXAM
                </span>
                <span style={{ fontWeight: 800, color: '#1e3a8a', fontSize: '16px' }}>
                  Final Exam Scheduled — 20 December 2026
                </span>
              </div>
              <span style={{ fontSize: '12px', color: '#2563eb', fontWeight: 700 }}>Sunday · 10:00 AM IST</span>
            </div>
            <div style={{ color: '#1e40af', fontSize: '13.5px', lineHeight: 1.5, marginBottom: '14px' }}>
              GTST+ Final Exam is scheduled for <strong>Sunday, 20 December 2026 (10:00 AM – 11:00 AM IST)</strong>. Candidate check-in begins at 09:50 AM. Please ensure your camera and microphone are tested ahead of time. A live countdown timer is now active in the Online Exam tab.
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('onlineexam')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 18px',
                borderRadius: '8px',
                background: '#2563eb',
                color: '#ffffff',
                border: 'none',
                fontWeight: 700,
                fontSize: '13px',
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(37, 99, 235, 0.25)'
              }}
            >
              <i className="fas fa-desktop" /> Go to Final Exam & Live Timer
            </button>
          </div>

          <div style={{ padding: '18px 22px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '15px' }}>Welcome to GTST+ Scholarship Exam 2026 Portal</div>
              <span style={{ fontSize: '12px', color: '#64748b' }}>Recent</span>
            </div>
            <div style={{ color: '#475569', fontSize: '13.5px', lineHeight: 1.5 }}>
              Your enrollment and profile details have been verified. You can access syllabus materials and verify camera/mic permissions before the exam.
            </div>
          </div>
          <div style={{ padding: '18px 22px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '15px' }}>Hall Ticket Released</div>
              <span style={{ fontSize: '12px', color: '#64748b' }}>Official</span>
            </div>
            <div style={{ color: '#475569', fontSize: '13.5px', lineHeight: 1.5 }}>
              Your official hall ticket is now ready for view and download under the <strong>Hall Ticket</strong> tab.
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // ============================================
  // RENDER REGISTER TAB
  // ============================================
  const renderRegisterTab = () => {
    // Only treat as paid if confirmed by server / isPaymentCompleteFinal
    const isPaid = isPaymentCompleteFinal;
    
    // If payment is complete, show completion message with royal blue theme
    if (isPaid) {
      const studentName = applicationData?.fullName || userData.name || sessionStorage.getItem('studentName') || 'Student';
      const regId = applicationData?.registrationId || userData.registrationId || sessionStorage.getItem('registrationId') || '';

      return (
        <div style={{ maxWidth: '1180px', margin: '0 auto', paddingBottom: '32px' }}>
          {/* Top Royal Blue Banner */}
          <div className="dashboard-banner-card" style={{
            background: 'linear-gradient(90deg, #024fd0 0%, #0c5ce3 55%, #0d63f0 100%)',
            borderRadius: '16px',
            padding: '24px 32px',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '20px',
            boxShadow: '0 8px 24px rgba(2, 79, 208, 0.22)',
            marginBottom: '24px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                background: 'rgba(255, 255, 255, 0.18)',
                backdropFilter: 'blur(8px)',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '22px',
                color: '#ffffff',
                flexShrink: 0
              }}>
                <i className="fas fa-check-circle" />
              </div>
              <div>
                <h1 style={{ fontSize: '26px', fontWeight: 800, margin: '0 0 4px', color: '#ffffff' }}>
                  Registration Complete
                </h1>
                <p style={{ margin: 0, color: 'rgba(255, 255, 255, 0.9)', fontSize: '13.5px' }}>
                  Your registration and enrollment for GTST+ Scholarship Examination 2026 is confirmed.
                </p>
              </div>
            </div>

            {/* Right Badge Pill */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.18)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              borderRadius: '999px',
              padding: '8px 20px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '13.5px',
              fontWeight: 700
            }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#4ade80' }} />
              Status: Enrolled & Active
            </div>
          </div>

          {/* Main Content White Card */}
          <div className="dashboard-content-card" style={{
            background: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            padding: '36px 32px',
            boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '26px',
              flexWrap: 'wrap',
              gap: '14px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '10px',
                  background: '#dcfce7',
                  color: '#16a34a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '18px'
                }}>
                  <i className="fas fa-id-card-alt" />
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#0f172a' }}>
                    Enrollment Confirmation
                  </h2>
                  <p style={{ margin: '3px 0 0', color: '#64748b', fontSize: '13px' }}>
                    Registration details and verified application summary
                  </p>
                </div>
              </div>

              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 16px',
                background: '#dcfce7',
                color: '#15803d',
                borderRadius: '999px',
                fontSize: '13px',
                fontWeight: 700
              }}>
                <i className="fas fa-check-circle" /> Verified Candidate
              </div>
            </div>

            {/* Details Grid (matching Profile theme) */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '16px',
              marginBottom: '28px'
            }}>
              <div style={{ background: '#f0f7ff', border: '1px solid #e0f2fe', borderRadius: '12px', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#e0edff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>
                  <i className="fas fa-user" />
                </div>
                <div>
                  <div style={{ fontSize: '11.5px', color: '#64748b', marginBottom: '2px' }}>Student Name</div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>{studentName}</div>
                </div>
              </div>

              <div style={{ background: '#fff7ed', border: '1px solid #ffedd5', borderRadius: '12px', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#ffedd5', color: '#ea580c', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>
                  <i className="far fa-id-card" />
                </div>
                <div>
                  <div style={{ fontSize: '11.5px', color: '#64748b', marginBottom: '2px' }}>Registration ID</div>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>{regId}</div>
                </div>
              </div>

              <div style={{ background: '#f0fdf4', border: '1px solid #dcfce7', borderRadius: '12px', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>
                  <i className="fas fa-credit-card" />
                </div>
                <div>
                  <div style={{ fontSize: '11.5px', color: '#64748b', marginBottom: '2px' }}>Payment Status</div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#16a34a' }}>✅ Completed (Paid)</div>
                </div>
              </div>

              <div style={{ background: '#f5f3ff', border: '1px solid #ede9fe', borderRadius: '12px', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#ede9fe', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>
                  <i className="fas fa-graduation-cap" />
                </div>
                <div>
                  <div style={{ fontSize: '11.5px', color: '#64748b', marginBottom: '2px' }}>Class</div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>
                    {applicationData?.classLevel || applicationData?.studentClass ? `Class ${applicationData.classLevel || applicationData.studentClass}` : <span style={{ color: '#94a3b8', fontStyle: 'italic', fontWeight: 500 }}>Not provided</span>}
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Action Navigation Buttons */}
            <div style={{
              display: 'flex',
              gap: '14px',
              flexWrap: 'wrap',
              borderTop: '1px solid #f1f5f9',
              paddingTop: '24px'
            }}>
              <button
                type="button"
                onClick={() => setActiveTab('hallticket')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '11px 22px',
                  background: '#2563eb',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '10px',
                  fontWeight: 600,
                  fontSize: '13.5px',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)'
                }}
              >
                <i className="fas fa-id-card" /> View Hall Ticket
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('application')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '11px 22px',
                  background: '#f8fafc',
                  color: '#0f172a',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  fontWeight: 600,
                  fontSize: '13.5px',
                  cursor: 'pointer'
                }}
              >
                <i className="fas fa-file-invoice" /> Application & Payment Status
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '11px 22px',
                  background: '#f8fafc',
                  color: '#0f172a',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  fontWeight: 600,
                  fontSize: '13.5px',
                  cursor: 'pointer'
                }}
              >
                <i className="fas fa-user" /> View Full Profile
              </button>
            </div>
          </div>
        </div>
      );
    }

    // Otherwise show the registration form
    return <Register />;
  };

  // ============================================
  // LOCKED SECTION PLACEHOLDER
  // ============================================
  const renderLockedSection = (label) => (
    <div style={{
      textAlign: 'center',
      padding: '60px 30px',
      background: 'white',
      borderRadius: '16px',
      border: '1px solid #e2e8f0',
      maxWidth: '600px',
      margin: '0 auto',
      boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
    }}>
      <div style={{
        width: '64px',
        height: '64px',
        borderRadius: '50%',
        background: '#fef3c7',
        color: '#d97706',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '26px',
        margin: '0 auto 20px'
      }}>
        <i className="fas fa-lock" />
      </div>
      <h2 style={{ color: '#0f172a', marginBottom: '10px', fontSize: '22px', fontWeight: 800 }}>
        {label} Locked
      </h2>
      <p style={{ color: '#64748b', fontSize: '14px', marginBottom: '24px', lineHeight: 1.6 }}>
        Complete your registration payment to unlock {label.toLowerCase()}.
      </p>
      <button
        onClick={() => setActiveTab('application')}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '12px 28px',
          background: '#2563eb',
          color: 'white',
          border: 'none',
          borderRadius: '10px',
          cursor: 'pointer',
          fontWeight: '600',
          fontSize: '14px',
          boxShadow: '0 4px 14px rgba(37, 99, 235, 0.25)'
        }}
      >
        <i className="fas fa-arrow-right" /> Check Payment Status
      </button>
    </div>
  );

  // ============================================
  // RENDER HALL TICKET TAB
  // ============================================
  const renderHallTicketTab = () => {
    if (hallTicketLoading) {
      return <div style={{ maxWidth: 680, margin: '0 auto', padding: 48, textAlign: 'center', color: '#475569' }}>Loading Hall Ticket status…</div>;
    }
    if (hallTicketError && !hallTicketData) {
      return (
        <div style={{ maxWidth: 680, margin: '0 auto', padding: 32, background: '#fff', borderRadius: 12, textAlign: 'center' }}>
          <h2 style={{ color: '#991b1b' }}>Hall Ticket unavailable</h2>
          <p style={{ color: '#475569' }}>{hallTicketError}</p>
          <button type="button" onClick={() => setActiveTab('application')} style={{ padding: '10px 16px', border: 0, borderRadius: 8, background: '#172554', color: '#fff', cursor: 'pointer' }}>
            Return to dashboard
          </button>
        </div>
      );
    }
    if (!hallTicketData?.released) {
      return (
        <div style={{ maxWidth: 680, margin: '0 auto', padding: '56px 32px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, textAlign: 'center', boxShadow: '0 12px 35px rgba(15, 23, 42, .08)' }}>
          <div style={{ width: 68, height: 68, margin: '0 auto 18px', borderRadius: '50%', display: 'grid', placeItems: 'center', background: '#eff6ff', color: '#1e3a8a', fontSize: 28 }}>
            <i className="fas fa-id-card" />
          </div>
          <div style={{ color: '#1e3a8a', fontSize: 12, fontWeight: 800, letterSpacing: 1, textTransform: 'uppercase' }}>GTST+ · Give Laurels Foundation</div>
          <h2 style={{ margin: '10px 0', color: '#172554', fontSize: 24 }}>Hall Ticket Not Released Yet</h2>
          <p style={{ margin: 0, color: '#64748b', lineHeight: 1.6 }}>Your official GTST Exam Hall Ticket will appear here once it has been released by the administrator.</p>
        </div>
      );
    }

    const student = hallTicketData.ticket;
    const currentRegistrationId = student.registrationId;
    const hallTicketNumber = student.hallTicketNumber || 'Not available';
    const studentName = student.fullName || 'Student';
    const ticketPhotoUrl = student.photoUrl
      ? (student.photoUrl.startsWith('http')
        ? student.photoUrl
        : `${process.env.REACT_APP_API_URL || 'http://localhost:8080/api'}${student.photoUrl}`)
      : null;
    const upcomingExam = getHallTicketExam(hallTicketData.exam);
    const examName = upcomingExam?.name || 'FINAL EXAM';
    const examTime = hallTicketData.exam?.time || EXAM_SCHEDULE.examTime;
    const formattedExamDate = upcomingExam?.date
      ? new Date(`${upcomingExam.date}T00:00:00`).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
      : 'Unavailable';
    const ticketFields = [
      ['Student Name', studentName],
      ['Hall Ticket Number', hallTicketNumber],
      ['Registration ID', currentRegistrationId],
      ['Date of Birth', formatDate(student.dateOfBirth || student.dob)],
      ['Class', student.classLevel || student.studentClass || 'Not available'],
      ['District', student.district || 'Not available'],
      ['School Name', student.schoolName || 'Not available'],
      ['Exam', examName],
      ['Exam Date', formattedExamDate],
      ['Exam Time', hallTicketData.exam?.time || EXAM_SCHEDULE.examTime]
    ];

    const downloadHallTicket = async () => {
      if (!hallTicketRef.current) return;
      setHallTicketDownloading(true);
      try {
        const canvas = await html2canvas(hallTicketRef.current, {
          scale: 2,
          backgroundColor: '#ffffff',
          logging: false,
          useCORS: true
        });
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        const imageHeight = canvas.height * pageWidth / canvas.width;
        const scale = Math.min(1, pageHeight / imageHeight);
        const width = pageWidth * scale;
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', (pageWidth - width) / 2, 0, width, imageHeight * scale);
        pdf.save(`GTST_HallTicket_${hallTicketNumber.replace(/[^A-Za-z0-9_-]+/g, '_')}.pdf`);
      } catch (error) {
        devError('Error generating Hall Ticket:', error);
        showToast('Unable to download the Hall Ticket. Please try again.', true);
      } finally {
        setHallTicketDownloading(false);
      }
    };

    return (
      <div style={{ maxWidth: '1180px', margin: '0 auto', paddingBottom: '32px' }}>
        {/* Top Royal Blue Banner */}
        <div className="dashboard-banner-card" style={{
          background: 'linear-gradient(90deg, #024fd0 0%, #0c5ce3 55%, #0d63f0 100%)',
          borderRadius: '16px',
          padding: '24px 32px',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '20px',
          boxShadow: '0 8px 24px rgba(2, 79, 208, 0.22)',
          marginBottom: '20px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              background: 'rgba(255, 255, 255, 0.18)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '22px',
              color: '#ffffff',
              flexShrink: 0
            }}>
              <i className="fas fa-id-card" />
            </div>
            <div>
              <h1 style={{ fontSize: '26px', fontWeight: 800, margin: '0 0 4px', color: '#ffffff' }}>
                Hall Ticket / Admit Card
              </h1>
              <p style={{ margin: 0, color: 'rgba(255, 255, 255, 0.9)', fontSize: '13.5px' }}>
                Official admit card and candidate credentials for GTST+ Scholarship Examination 2026.
              </p>
            </div>
          </div>

          <div style={{
            background: 'rgba(255, 255, 255, 0.18)',
            border: '1px solid rgba(255, 255, 255, 0.3)',
            borderRadius: '999px',
            padding: '8px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '13.5px',
            fontWeight: 700
          }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#4ade80' }} />
            Hall Ticket Verified
          </div>
        </div>

        <style>{`
          .gtst-hall-ticket-header-copy { min-width: 0; }
          .gtst-hall-ticket-header-copy h1 { overflow-wrap: anywhere; }
          @media (max-width: 640px) {
            .gtst-hall-ticket-header { flex-wrap: wrap; justify-content: center; text-align: center; }
            .gtst-hall-ticket-header-copy { flex-basis: 100% !important; order: 3; }
            .gtst-hall-ticket-candidate { grid-template-columns: minmax(0, 1fr) !important; }
            .gtst-hall-ticket-photo { width: 122px; justify-self: center; grid-row: 2; }
            .gtst-hall-ticket-student-fields { grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr)) !important; }
            .gtst-hall-ticket-sections { grid-template-columns: minmax(0, 1fr) !important; }
          }
          @media print {
            @page { size: A4 portrait; margin: 8mm; }
            html, body { background: #fff !important; }
            body * { visibility: hidden !important; }
            .gtst-hall-ticket-print, .gtst-hall-ticket-print * { visibility: visible !important; }
            .gtst-hall-ticket-print {
              position: absolute !important;
              inset: 0 auto auto 0 !important;
              width: 100% !important;
              max-width: none !important;
              margin: 0 !important;
              box-shadow: none !important;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
              /* keep the whole ticket on one A4 sheet */
              zoom: 0.76;
            }
          }
        `}</style>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginBottom: '18px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={downloadHallTicket}
            disabled={hallTicketDownloading}
            style={{
              padding: '11px 22px', border: 'none', borderRadius: '10px',
              background: hallTicketDownloading ? '#64748b' : '#2563eb',
              color: '#fff', fontWeight: 700, cursor: hallTicketDownloading ? 'wait' : 'pointer',
              boxShadow: '0 4px 14px rgba(37, 99, 235, 0.25)',
              display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13.5px'
            }}
          >
            <i className={`fas ${hallTicketDownloading ? 'fa-spinner fa-spin' : 'fa-download'}`} />{' '}
            {hallTicketDownloading ? 'Generating PDF...' : 'Download Hall Ticket'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            style={{
              padding: '11px 22px', border: '1px solid #2563eb', borderRadius: '10px',
              background: '#fff', color: '#2563eb', fontWeight: 700, cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13.5px'
            }}
          >
            <i className="fas fa-print" /> Print Hall Ticket
          </button>
        </div>

        <article
          ref={hallTicketRef}
          className="gtst-hall-ticket-print"
          style={{
            position: 'relative', overflow: 'hidden', background: '#fff',
            border: '1px solid #d6e6f7', borderRadius: '14px',
            boxShadow: '0 12px 35px rgba(15, 23, 42, 0.10)', color: '#172554'
          }}
        >
          <div style={{
            padding: '18px 24px', color: '#10245b',
            background: 'linear-gradient(110deg, #fff 0%, #f2f9ff 100%)',
            borderBottom: '1px solid #dbeafe',
            display: 'flex', alignItems: 'center', gap: '18px'
          }} className="gtst-hall-ticket-header">
            <img src="/LOGO.png" alt="Give Laurels Foundation of India logo" style={{ width: 84, height: 84, objectFit: 'contain', flexShrink: 0 }} />
            <div className="gtst-hall-ticket-header-copy" style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ fontSize: '13px', fontWeight: 800, letterSpacing: '1.4px', textTransform: 'uppercase', color: '#1e3a8a' }}>
                Give Laurels Foundation of India
              </div>
              <h1 style={{ margin: '6px 0 3px', color: '#10245b', fontSize: '24px', lineHeight: 1.15 }}>GTST+ SCHOLARSHIP FINAL EXAM 2026</h1>
              <div style={{ fontSize: '13px', color: '#64748b' }}>Global Talent Scholarship Test Plus</div>
              <div style={{
                display: 'inline-block', marginTop: 8, padding: '4px 14px', borderRadius: 999,
                background: '#10245b', color: '#fff', fontSize: 12, fontWeight: 800, letterSpacing: '1.2px'
              }}>HALL TICKET</div>
              <div style={{ marginTop: 8, color: '#c2410c', fontSize: 18, fontWeight: 800, letterSpacing: '1.5px' }}>
                {examName || 'MOCK EXAM 1'}
              </div>
            </div>
            <img src="/gtst_logo.png" alt="GTST+ logo" style={{ width: 118, height: 84, objectFit: 'contain', flexShrink: 0 }} />
          </div>

          <div style={{ margin: '14px 22px', padding: '9px 12px', display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', borderRadius: 8, background: '#eff8ff', color: '#1769e0', fontSize: 12 }}>
            <strong><i className="fas fa-circle" style={{ color: '#10b981', marginRight: 8 }} />{examName ? `${examName} · ` : 'MOCK EXAM 1 · '}ONLINE EXAMINATION</strong>
            <span style={{ color: '#10245b', fontWeight: 700 }}>
              <i className="fas fa-calendar-alt" /> {formattedExamDate} &nbsp;·&nbsp; <i className="fas fa-clock" /> {examTime}
            </span>
          </div>

          <div style={{ padding: '0 22px 22px' }}>
            <div style={{
              padding: '14px 16px', border: '1px solid #d6e6f7', borderRadius: 10,
              display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 122px',
              gap: '16px', alignItems: 'center'
            }} className="gtst-hall-ticket-candidate">
              <div style={{ gridColumn: '1 / -1', marginBottom: -2, color: '#10245b', fontSize: 15, fontWeight: 800 }}>CANDIDATE DETAILS</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: '10px' }} className="gtst-hall-ticket-student-fields">
                {ticketFields.map(([label, value]) => (
                  <div key={label} style={{ padding: '9px 10px', borderBottom: '1px solid #dbeafe', minWidth: 0 }}>
                    <div style={{ color: '#64748b', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.4px' }}>{label}</div>
                    <div style={{ marginTop: '4px', color: '#10245b', fontSize: '13px', fontWeight: 700, overflowWrap: 'anywhere' }}>{value}</div>
                  </div>
                ))}
              </div>
              <div className="gtst-hall-ticket-photo" style={{
                height: '144px', border: '1px solid #dbeafe', borderRadius: '9px',
                background: '#f8fafc', display: 'grid', placeItems: 'center', overflow: 'hidden'
              }}>
                {ticketPhotoUrl && !profilePhotoLoadFailed ? (
                  <img
                    src={ticketPhotoUrl}
                    alt="Student"
                    crossOrigin="anonymous"
                    onError={() => setProfilePhotoLoadFailed(true)}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <div style={{ textAlign: 'center', color: '#64748b' }}>
                    <i className="fas fa-user-circle" style={{ fontSize: '54px' }} />
                    <div style={{ marginTop: '6px', fontSize: '11px' }}>Student Photo</div>
                  </div>
                )}
              </div>
            </div>

            <section style={{ marginTop: 14, padding: '14px 16px', borderRadius: 10, background: '#f7fbff', border: '1px solid #dbeafe' }}>
              <h2 style={{ margin: '0 0 12px', color: '#10245b', fontSize: 15 }}>BEFORE THE EXAMINATION</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
                {[
                  ['1', 'DEVICE READY', 'Use a laptop/desktop with a stable internet connection and the charger connected.', 'fa-laptop'],
                  ['2', 'IDENTITY READY', 'Keep this Hall Ticket and your registered mobile number with you.', 'fa-id-card'],
                  ['3', 'CAMERA & MIC ON', 'Sit in a well-lit, quiet place. Camera and microphone are used for proctoring.', 'fa-video']
                ].map(([number, title, description, icon]) => (
                  <div key={number} style={{ minHeight: 86, padding: 12, display: 'flex', alignItems: 'flex-start', gap: 10, background: '#fff', border: '1px solid #dbeafe', borderRadius: 10 }}>
                    <span style={{ width: 27, height: 27, flexShrink: 0, display: 'grid', placeItems: 'center', borderRadius: '50%', background: '#eff6ff', color: '#1769e0', fontWeight: 800 }}>{number}</span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ color: '#10245b', fontSize: 11, fontWeight: 800 }}><i className={`fas ${icon}`} style={{ marginRight: 6 }} />{title}</div>
                      <div style={{ marginTop: 5, color: '#64748b', fontSize: 11, lineHeight: 1.45 }}>{description}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section style={{ marginTop: 14, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: 12 }} className="gtst-hall-ticket-sections">
              <div style={{ padding: '14px 16px', border: '1px solid #dbeafe', borderRadius: 10 }}>
                <h2 style={{ margin: '0 0 10px', color: '#10245b', fontSize: 15 }}>IMPORTANT INSTRUCTIONS</h2>
                <ol style={{ margin: 0, paddingLeft: 24, color: '#64748b', fontSize: 12, lineHeight: 1.75 }}>
                  <li>This Hall Ticket is valid only for the candidate named above for the GTST+ 2026 examination.</li>
                  <li>Log in with your registered credentials before the scheduled start time.</li>
                  <li>Answers are auto-saved. Review unanswered questions and submit before the timer ends.</li>
                  <li>Do not refresh or close the exam page while the examination is in progress.</li>
                  <li>Keep your camera and microphone switched on for the entire examination.</li>
                  <li>Contact Give Laurels Foundation support immediately if any detail on this ticket is incorrect.</li>
                </ol>
              </div>
              <div style={{ padding: '14px 16px', textAlign: 'center', border: '1px solid #dbeafe', borderRadius: 10, background: '#f7fbff' }}>
                <h2 style={{ margin: '0 0 6px', color: '#10245b', fontSize: 14 }}>HALL TICKET VERIFICATION</h2>
                <div style={{ color: '#64748b', fontSize: 12, overflowWrap: 'anywhere' }}>
                  Hall Ticket No: <strong style={{ color: '#1769e0' }}>{hallTicketNumber}</strong>
                </div>
                <a href={hallTicketData.qrUrl} target="_blank" rel="noreferrer" aria-label="Open hall ticket verification link"
                  style={{ display: 'inline-grid', placeItems: 'center', margin: '12px auto 0', padding: 8, background: '#fff', borderRadius: 8 }}>
                  <QRCodeImage value={hallTicketData.qrUrl} size={156} label="Hall ticket verification QR code" />
                </a>
                <div style={{ marginTop: 6, color: '#64748b', fontSize: 11 }}>Scan to Exam portel</div>
              </div>
            </section>

            <div style={{
              marginTop: 14, padding: '14px 18px', display: 'flex', justifyContent: 'space-between',
              alignItems: 'center', gap: 14, flexWrap: 'wrap',
              border: '1px solid #86efac', borderRadius: 10, background: '#f0fdf4'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ width: 48, height: 48, display: 'grid', placeItems: 'center', borderRadius: '50%', background: '#16a34a', color: '#fff', fontSize: 22 }}><i className="fas fa-check" /></span>
                <div>
                  <div style={{ color: '#15803d', fontSize: 15, fontWeight: 900 }}>OFFICIAL HALL TICKET</div>
                  <div style={{ marginTop: 4, color: '#166534', fontSize: 12 }}>Registration and payment confirmed for GTST+ 2026.</div>
                </div>
              </div>
              <div style={{ textAlign: 'right', color: '#10245b', fontSize: 12 }}>
                <div>Give Laurels Foundation of India</div>
                <div style={{ marginTop: 3, color: '#64748b' }}>GTST+ 2026</div>
              </div>
            </div>
          </div>
          <div style={{ padding: '10px 24px', background: '#f1f5f9', color: '#64748b', fontSize: 10, textAlign: 'center' }}>
            Give Laurels Foundation of India · GTST+ Scholarship Examination 2026 · Computer-generated Hall Ticket
          </div>
        </article>
      </div>
    );
  };

  // ============================================
  // ONLINE EXAM TAB (Exact layout matching screenshot)
  // ============================================
  const renderOnlineExamTab = () => {
    const examPortalLink = examPortalUrl || hallTicketData?.examUrl || hallTicketData?.qrUrl || 'https://exam.givelaurelsfoundation.com';

    const systemChecks = [
      { id: 'camera', label: 'Camera Access', icon: 'fas fa-camera' },
      { id: 'mic', label: 'Microphone Access', icon: 'fas fa-microphone' },
      { id: 'loc', label: 'Location Permission', icon: 'fas fa-map-marker-alt' },
      { id: 'screen', label: 'Fullscreen Mode', icon: 'fas fa-desktop' },
      { id: 'net', label: 'Internet Connection', icon: 'fas fa-wifi' },
      { id: 'battery', label: 'Battery & Power Status', icon: 'fas fa-battery-three-quarters' },
      { id: 'browser', label: 'Browser Compatibility', icon: 'fab fa-chrome' }
    ];

    return (
      <div style={{ maxWidth: '1100px', margin: '0 auto', paddingBottom: '32px' }}>
        {/* Top Header Banner */}
        <div className="dashboard-banner-card" style={{
          background: 'linear-gradient(90deg, #074fb7 0%, #0d5cda 45%, #0e67ec 100%)',
          borderRadius: '16px',
          padding: '24px 32px',
          color: '#ffffff',
          boxShadow: '0 8px 24px rgba(7, 79, 183, 0.22)',
          marginBottom: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '20px'
        }}>
          {/* Left: Illustration + Titles */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '22px' }}>
            {/* SVG Illustration: Laptop + Cap + Checklist + Clock */}
            <div className="banner-illustration-box" style={{ width: '88px', height: '76px', flexShrink: 0, position: 'relative' }}>
              <svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%' }}>
                {/* Desk/Base */}
                <path d="M10 64h80a4 4 0 0 1 4 4v2H6v-2a4 4 0 0 1 4-4z" fill="#cbd5e1" />
                <rect x="38" y="64" width="24" height="2.5" rx="1.25" fill="#94a3b8" />
                {/* Laptop Stand/Frame */}
                <rect x="18" y="20" width="64" height="44" rx="4" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
                <rect x="22" y="24" width="56" height="36" rx="2" fill="#e0f2fe" />
                {/* Screen checklist lines */}
                <path d="M32 31h20M32 38h24M32 45h18" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
                <path d="M26 31l2 2 3.5-4M26 38l2 2 3.5-4M26 45l2 2 3.5-4" stroke="#0284c7" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                {/* Graduation Cap on Top */}
                <path d="M50 4L24 15l26 11 26-11L50 4z" fill="#1e3a8a" />
                <path d="M35 19v9c0 5 6.7 9 15 9s15-4 15-9v-9l-15 6-15-6z" fill="#1d4ed8" />
                <path d="M72 16v13" stroke="#fbbf24" strokeWidth="1.6" strokeLinecap="round" />
                <circle cx="72" cy="30" r="1.6" fill="#fbbf24" />
                {/* Ink/Bottle on left */}
                <path d="M8 58h5v10H8z" fill="#38bdf8" opacity="0.8" rx="1" />
                <path d="M9 55h3v3H9z" fill="#93c5fd" />
                {/* Timer/Clock on right */}
                <circle cx="85" cy="62" r="9.5" fill="#ffffff" stroke="#0284c7" strokeWidth="2" />
                <path d="M85 57v5l3 2" stroke="#0284c7" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </div>
            <div>
              <h1 style={{ fontSize: '27px', fontWeight: 800, margin: '0 0 6px', letterSpacing: '-0.3px', color: '#ffffff' }}>
                GTST+ Online Final Exam
              </h1>
              <p style={{ margin: 0, color: 'rgba(255, 255, 255, 0.92)', fontSize: '14.5px', fontWeight: 400 }}>
                Scheduled for Sunday, 20 December 2026. Be ready and perform your best!
              </p>
              <div style={{ width: '48px', height: '3.5px', background: '#38bdf8', borderRadius: '3px', marginTop: '10px' }} />
            </div>
          </div>

          {/* Right: Check-in & Start timing Pill */}
          <div style={{
            background: 'rgba(255, 255, 255, 0.12)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(255, 255, 255, 0.22)',
            borderRadius: '14px',
            padding: '12px 22px',
            display: 'flex',
            alignItems: 'center',
            gap: '18px'
          }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '15px',
              color: '#074fb7',
              fontWeight: 800,
              flexShrink: 0
            }}>
              <i className="fas fa-info" />
            </div>
            <div>
              <div style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.85)', fontWeight: 500 }}>
                Student check-in opens at
              </div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: '#ffffff', marginTop: '2px', letterSpacing: '-0.2px' }}>
                9:50 AM
              </div>
            </div>
            <div style={{ width: '1px', height: '32px', background: 'rgba(255, 255, 255, 0.25)' }} />
            <div>
              <div style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.85)', fontWeight: 500 }}>
                Exam starts at
              </div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: '#ffffff', marginTop: '2px', letterSpacing: '-0.2px' }}>
                10:00 AM (15 Nov)
              </div>
            </div>
          </div>
        </div>

        {/* Middle Two-Column Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))',
          gap: '20px',
          marginBottom: '20px'
        }}>
          {/* Card 1: Exam Details */}
          <div className="dashboard-content-card" style={{
            background: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            padding: '24px 28px',
            boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}>
            <div>
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '22px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <i className="far fa-file-alt" style={{ color: '#1d68ed', fontSize: '19px' }} />
                  <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#0f172a' }}>
                    Exam Details
                  </h2>
                </div>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 14px',
                  background: '#e6f9f0',
                  color: '#059669',
                  borderRadius: '999px',
                  fontSize: '12.5px',
                  fontWeight: 600
                }}>
                  <i className="far fa-calendar-alt" style={{ fontSize: '12px' }} /> Mock 2 Upcoming
                </span>
              </div>

              {/* Grid: 3 items in top row, 2 items in bottom row */}
              <div className="online-exam-details-grid-3" style={{
                display: 'grid',
                gridTemplateColumns: '1.4fr 1fr 1.1fr',
                gap: '14px',
                paddingBottom: '20px',
                borderBottom: '1px solid #f1f5f9'
              }}>
                {/* Exam Name */}
                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                  <div style={{ color: '#1d68ed', fontSize: '18px', marginTop: '1px' }}>
                    <i className="far fa-file-alt" />
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 500, marginBottom: '3px' }}>Exam Name</div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a', lineHeight: 1.35 }}>
                      GTST+ Final Exam
                    </div>
                  </div>
                </div>

                {/* Date */}
                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', borderLeft: '1px solid #f1f5f9', paddingLeft: '14px' }}>
                  <div style={{ color: '#1d68ed', fontSize: '18px', marginTop: '1px' }}>
                    <i className="far fa-calendar-alt" />
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 500, marginBottom: '3px' }}>Date</div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a' }}>
                      20 Dec 2026
                    </div>
                  </div>
                </div>

                {/* Time */}
                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', borderLeft: '1px solid #f1f5f9', paddingLeft: '14px' }}>
                  <div style={{ color: '#1d68ed', fontSize: '18px', marginTop: '1px' }}>
                    <i className="far fa-clock" />
                  </div>
                  <div>
                    {(() => {
                      const studentSlot = getStudentExamSlot(applicationData?.studentClass || applicationData?.classLevel || sessionStorage.getItem('studentClass'));
                      return (
                        <>
                          <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 500, marginBottom: '3px' }}>
                            {studentSlot.match ? `Time (${studentSlot.class})` : 'Time'}
                          </div>
                          <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
                            {studentSlot.match ? studentSlot.time : 'Class-wise (10 AM - 5 PM)'}
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveTab('examschedule')}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#2563eb',
                              fontSize: '11px',
                              fontWeight: 700,
                              padding: 0,
                              marginTop: '3px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px'
                            }}
                          >
                            <span>View Timetable</span>
                            <i className="fas fa-arrow-right" style={{ fontSize: '9px' }} />
                          </button>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* Row 2 */}
              <div className="online-exam-details-grid-2" style={{
                display: 'grid',
                gridTemplateColumns: '1.4fr 2.1fr',
                gap: '14px',
                paddingTop: '18px',
                marginBottom: '26px'
              }}>
                {/* Duration */}
                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                  <div style={{ color: '#1d68ed', fontSize: '18px', marginTop: '1px' }}>
                    <i className="fas fa-hourglass-start" />
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 500, marginBottom: '3px' }}>Duration</div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a' }}>
                      60 Minutes
                    </div>
                  </div>
                </div>

                {/* Sections */}
                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', borderLeft: '1px solid #f1f5f9', paddingLeft: '14px' }}>
                  <div style={{ color: '#1d68ed', fontSize: '18px', marginTop: '1px' }}>
                    <i className="fas fa-layer-group" />
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 500, marginBottom: '3px' }}>Sections</div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a' }}>
                      4 Sections (15 Questions each)
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Start Exam Button Box with Live Timer */}
            <div style={{
              background: 'linear-gradient(135deg, #f0f7ff 0%, #e0effe 100%)',
              border: '1.5px solid #bfdbfe',
              borderRadius: '14px',
              padding: '22px 20px',
              textAlign: 'center',
              boxShadow: '0 4px 16px rgba(37, 99, 235, 0.08)'
            }}>
              {/* Countdown Timer Display */}
              <div style={{ marginBottom: '16px' }}>
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: '#dbeafe',
                  color: '#1d4ed8',
                  padding: '3px 10px',
                  borderRadius: '20px',
                  fontSize: '11px',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.6px',
                  marginBottom: '10px'
                }}>
                  <span style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    background: examCountdown.isLive ? '#22c55e' : '#2563eb',
                    display: 'inline-block',
                    animation: 'pulseAlertDot 1.5s infinite ease-in-out'
                  }} />
                  <span>{examCountdown.isLive ? 'EXAM IS LIVE NOW' : 'FINAL EXAM COUNTDOWN'}</span>
                </div>

                {/* 4 Box Grid Timer */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  marginBottom: '10px'
                }}>
                  {[
                    { label: 'DAYS', val: examCountdown.days },
                    { label: 'HOURS', val: examCountdown.hours },
                    { label: 'MINS', val: examCountdown.minutes },
                    { label: 'SECS', val: examCountdown.seconds }
                  ].map((unit, uIdx) => (
                    <div key={uIdx} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div className="countdown-unit-box" style={{
                        background: '#ffffff',
                        border: '1px solid #bfdbfe',
                        borderRadius: '10px',
                        padding: '8px 12px',
                        minWidth: '58px',
                        boxShadow: '0 2px 6px rgba(37, 99, 235, 0.1)'
                      }}>
                        <div className="countdown-digit" style={{ fontSize: '24px', fontWeight: 900, color: '#1e3a8a', lineHeight: 1 }}>
                          {String(unit.val).padStart(2, '0')}
                        </div>
                        <div className="countdown-label" style={{ fontSize: '9.5px', fontWeight: 800, color: '#64748b', marginTop: '4px', letterSpacing: '0.5px' }}>
                          {unit.label}
                        </div>
                      </div>
                      {uIdx < 3 && <span style={{ fontSize: '18px', fontWeight: 900, color: '#93c5fd' }}>:</span>}
                    </div>
                  ))}
                </div>

                <div style={{ fontSize: '12.5px', color: '#1e40af', fontWeight: 600 }}>
                  {examCountdown.isLive
                    ? '🟢 Exam session is live! Click below to start.'
                    : 'Final Exam starts on Sunday, 20 December 2026 at 10:00 AM IST.'}
                </div>
              </div>

              {/* Start Exam Button */}
              <a
                className="start-exam-btn"
                href={examPortalLink}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px',
                  width: '100%',
                  maxWidth: '340px',
                  padding: '13px 28px',
                  background: examCountdown.isLive
                    ? 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)'
                    : 'linear-gradient(135deg, #1d68ed 0%, #1e40af 100%)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '15px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(29, 104, 237, 0.28)',
                  textDecoration: 'none',
                  transition: 'all 0.2s ease'
                }}
              >
                <i className={examCountdown.isLive ? 'fas fa-play' : 'fas fa-clock'} style={{ fontSize: '13px' }} />
                <span>
                  {examCountdown.isLive ? 'Start Final Exam Now' : 'Launch Final Exam Portal'}
                </span>
              </a>

              <div style={{ color: '#475569', fontSize: '12px', marginTop: '10px' }}>
                Candidate check-in opens at 09:50 AM IST. Please verify system readiness below.
              </div>
            </div>
          </div>

          {/* Card 2: Before You Start - System Check */}
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            padding: '24px 28px',
            boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
          }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
              <i className="fas fa-shield-alt" style={{ color: '#1d68ed', fontSize: '19px' }} />
              <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#0f172a' }}>
                Before You Start - System Check
              </h2>
            </div>

            {/* Checklist Rows */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {systemChecks.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    background: '#f8fafc',
                    border: '1px solid #f1f5f9'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '22px', textAlign: 'center', color: '#1d68ed', fontSize: '16px' }}>
                      <i className={item.icon} />
                    </div>
                    <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#1e293b' }}>
                      {item.label}
                    </span>
                  </div>
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '3px 12px',
                    background: '#e6f9f0',
                    color: '#16a34a',
                    borderRadius: '999px',
                    fontSize: '11.5px',
                    fontWeight: 700
                  }}>
                    <i className="fas fa-check-circle" style={{ fontSize: '11px' }} /> Ready
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Card: Important Instructions */}
        <div style={{
          background: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          padding: '24px 28px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
        }}>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
            <i className="far fa-clipboard" style={{ color: '#1d68ed', fontSize: '19px' }} />
            <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#0f172a' }}>
              Important Instructions
            </h2>
          </div>

          {/* 4 Numbered Steps in yellow container */}
          <div style={{
            background: '#fffdf5',
            border: '1px solid #fef3c7',
            borderRadius: '12px',
            padding: '16px 20px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '16px'
          }}>
            {/* Step 1 */}
            <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
              <div style={{
                width: '22px',
                height: '22px',
                borderRadius: '50%',
                background: '#1d68ed',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '11.5px',
                fontWeight: 700,
                flexShrink: 0,
                marginTop: '1px'
              }}>
                1
              </div>
              <div style={{ fontSize: '12.5px', color: '#1e293b', lineHeight: 1.45, fontWeight: 500 }}>
                Allow all required permissions (camera, microphone, location, etc.).
              </div>
            </div>

            {/* Step 2 */}
            <div style={{
              display: 'flex',
              gap: '12px',
              alignItems: 'flex-start',
              borderLeft: '1px solid #fde68a',
              paddingLeft: '16px'
            }}>
              <div style={{
                width: '22px',
                height: '22px',
                borderRadius: '50%',
                background: '#1d68ed',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '11.5px',
                fontWeight: 700,
                flexShrink: 0,
                marginTop: '1px'
              }}>
                2
              </div>
              <div style={{ fontSize: '12.5px', color: '#1e293b', lineHeight: 1.45, fontWeight: 500 }}>
                Do not switch tabs or use right click.
              </div>
            </div>

            {/* Step 3 */}
            <div style={{
              display: 'flex',
              gap: '12px',
              alignItems: 'flex-start',
              borderLeft: '1px solid #fde68a',
              paddingLeft: '16px'
            }}>
              <div style={{
                width: '22px',
                height: '22px',
                borderRadius: '50%',
                background: '#1d68ed',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '11.5px',
                fontWeight: 700,
                flexShrink: 0,
                marginTop: '1px'
              }}>
                3
              </div>
              <div style={{ fontSize: '12.5px', color: '#1e293b', lineHeight: 1.45, fontWeight: 500 }}>
                Fullscreen mode is required during the exam.
              </div>
            </div>

            {/* Step 4 */}
            <div style={{
              display: 'flex',
              gap: '12px',
              alignItems: 'flex-start',
              borderLeft: '1px solid #fde68a',
              paddingLeft: '16px'
            }}>
              <div style={{
                width: '22px',
                height: '22px',
                borderRadius: '50%',
                background: '#1d68ed',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '11.5px',
                fontWeight: 700,
                flexShrink: 0,
                marginTop: '1px'
              }}>
                4
              </div>
              <div style={{ fontSize: '12.5px', color: '#1e293b', lineHeight: 1.45, fontWeight: 500 }}>
                Once a section is completed, you cannot go back to the previous section.
              </div>
            </div>
          </div>

          {/* Bottom Red Warning Bar */}
          <div style={{
            background: '#fff1f2',
            border: '1px solid #ffe4e6',
            borderRadius: '10px',
            padding: '12px 18px',
            marginTop: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <div style={{
              width: '22px',
              height: '22px',
              borderRadius: '50%',
              background: '#ef4444',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '13px',
              fontWeight: 800,
              flexShrink: 0
            }}>
              !
            </div>
            <span style={{ color: '#e11d48', fontSize: '13px', fontWeight: 600 }}>
              Do not use remote desktop or any screen sharing software. This exam is monitored for fair conduct.
            </span>
          </div>
        </div>
      </div>
    );
  };

  // ============================================
  // EXAM RESULT TAB
  // ============================================
  // ============================================
  // EXAM RESULT TAB (Powered by Supabase)
  // ============================================
  const renderExamResultTab = () => {
    const currentRegId = registrationId ||
      applicationData?.registration_id ||
      applicationData?.registrationId ||
      userData?.registrationId ||
      userData?.registration_id ||
      sessionStorage.getItem('registrationId') ||
      localStorage.getItem('registrationId') ||
      (typeof window !== 'undefined' ? (new URLSearchParams(window.location.search).get('registrationId') || new URLSearchParams(window.location.search).get('regId')) : '') ||
      '';

    const currentAadhaar = applicationData?.aadhaar_number ||
      applicationData?.aadhaarNumber ||
      userData?.aadhaar_number ||
      userData?.aadhaarNumber ||
      sessionStorage.getItem('aadhaarNumber') ||
      sessionStorage.getItem('studentAadhaar') ||
      localStorage.getItem('aadhaarNumber') ||
      (typeof window !== 'undefined' ? (new URLSearchParams(window.location.search).get('aadhaar') || new URLSearchParams(window.location.search).get('aadhaarNumber')) : '') ||
      '';

    return (
      <StudentExamResults
        student={applicationData || userData}
        registrationId={currentRegId}
        aadhaarNumber={currentAadhaar}
      />
    );
  };

  // ============================================
  // RENDER ACTIVE TAB CONTENT
  // ============================================
  const renderActiveTabContent = () => {
    switch (activeTab) {
      case 'register':
        return renderRegisterTab();

      case 'application':
      case 'payment':
        return renderApplicationAndPaymentStatus();

      case 'profile':
        return renderProfile();

      case 'hallticket':
        return renderHallTicketTab();

      case 'studymaterials':
        return isPaymentCompleteFinal ? <StudentStudyMaterials studentClass={applicationData?.studentClass || applicationData?.classLevel || applicationData?.class || sessionStorage.getItem('studentClass')} /> : renderLockedSection('Study Materials');

      case 'onlineexam':
        return renderOnlineExamTab();

      case 'examschedule':
        return renderExamScheduleTab();

      case 'examresult':
        return renderExamResultTab();

      case 'certificate':
        return renderCertificateTab();

      case 'notifications':
        return renderNotificationsTab();

      default:
        return renderApplicationStatus();
    }
  };

  // The uploaded student photo (Document Upload step) doubles as the avatar
  // everywhere in the portal - header, profile page, sidebar - falling back
  // to the initial-letter avatar if none was uploaded yet or the signed URL
  // fails to load (see profilePhotoLoadFailed).
  const avatarPhotoUrl = applicationData?.photoUrl;
  const avatarPhotoSrc = avatarPhotoUrl
    ? (avatarPhotoUrl.startsWith('http') ? avatarPhotoUrl : `${process.env.REACT_APP_API_URL || 'http://localhost:8080/api'}${avatarPhotoUrl}`)
    : null;

  // ============================================
  // MAIN RETURN
  // ============================================
  return (
    <div className="student-dashboard-root" style={{
      display: 'flex',
      height: '100vh',
      maxHeight: '100vh',
      overflow: 'hidden',
      background: '#f0f4f8',
      width: '100vw',
      maxWidth: '100vw'
    }}>
      {/* Toast Notification */}
      {toast.show && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          zIndex: 99999,
          padding: '14px 24px',
          borderRadius: '12px',
          background: toast.isError ? '#ef4444' : '#22c55e',
          color: 'white',
          fontWeight: '600',
          fontSize: '14px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
          animation: 'slideInRight 0.3s ease',
          maxWidth: '90%'
        }}>
          {toast.message}
        </div>
      )}

      {/* Sidebar */}
      <nav className="sidebar-nav" style={{
        width: '265px',
        background: 'linear-gradient(180deg, #051438 0%, #061944 50%, #030e28 100%)',
        borderRight: '1px solid rgba(255, 255, 255, 0.05)',
        padding: '16px 12px 14px',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        maxHeight: '100vh',
        overflowY: 'auto',
        flexShrink: 0,
        zIndex: 100,
        boxShadow: '4px 0 24px rgba(0, 0, 0, 0.28)',
        color: '#ffffff',
        scrollbarWidth: 'none',
        msOverflowStyle: 'none'
      }}>
        {/* Brand */}
        <div className="sidebar-brand" style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          marginBottom: '0.8rem',
          paddingBottom: '0.8rem',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
        }}>
          <div style={{
            width: '54px',
            height: '54px',
            borderRadius: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '6px',
            flexShrink: 0
          }}>
            <img
              src="/gtst_logo.png"
              alt="GTST+ Logo"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain'
              }}
            />
          </div>
          <div style={{
            fontWeight: 800,
            fontSize: '14px',
            color: '#ffffff',
            letterSpacing: '0.2px',
            lineHeight: 1.2
          }}>
            Scholarship Exam 2026
          </div>
          <div style={{
            fontSize: '10px',
            color: '#93c5fd',
            marginTop: '3px',
            opacity: 0.85,
            letterSpacing: '0.1px'
          }}>
            Your Talent. Our Support. A Brighter Future.
          </div>
        </div>

        {/* Menu */}
        <div className="sidebar-menu" style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
          {menuItems.map((item) => {
            const active = isActive(item.tab);
            return (
              <div
                key={item.tab}
                onClick={() => {
                  if (item.locked) {
                    showToast('🔒 Complete your payment to unlock this section.', true);
                    return;
                  }
                  setActiveTab(item.tab);
                  if (item.path && item.path.startsWith('#')) {
                    try {
                      window.location.hash = item.path;
                    } catch (e) {}
                  }
                  setIsMobileMenuOpen(false);
                }}
                title={item.locked ? 'Unlocks after payment is confirmed' : undefined}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '7px 11px',
                  borderRadius: '11px',
                  color: active ? '#ffffff' : 'rgba(255, 255, 255, 0.92)',
                  textDecoration: 'none',
                  fontWeight: active ? '600' : '500',
                  fontSize: '13px',
                  transition: 'all 0.16s ease',
                  background: active 
                    ? 'linear-gradient(90deg, #0066ff 0%, #007bfb 100%)' 
                    : 'transparent',
                  boxShadow: active ? '0 4px 14px rgba(0, 102, 255, 0.35)' : 'none',
                  cursor: item.locked ? 'not-allowed' : 'pointer',
                  opacity: item.locked ? 0.45 : 1,
                  position: 'relative'
                }}
                onMouseEnter={(e) => {
                  if (!active && !item.locked) {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!active && !item.locked) {
                    e.currentTarget.style.background = 'transparent';
                  }
                }}
              >
                {/* Icon Box */}
                <div style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '8px',
                  background: active ? 'rgba(255, 255, 255, 0.22)' : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <i 
                    className={`fas ${item.locked ? 'fa-lock' : item.icon}`} 
                    style={{
                      color: active ? '#ffffff' : (item.locked ? '#64748b' : item.iconColor || '#38bdf8'),
                      fontSize: '15px'
                    }}
                  />
                </div>

                {/* Label */}
                <span style={{ 
                  lineHeight: 1.25, 
                  flex: 1, 
                  whiteSpace: item.label.includes('\n') ? 'pre-line' : 'nowrap' 
                }}>
                  {item.label}
                </span>

                {/* Badges / Active Arrow */}
                {item.badgeType === 'check' && (
                  <span style={{
                    marginLeft: 'auto',
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    background: '#22c55e',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '11px',
                    fontWeight: 800,
                    flexShrink: 0,
                    boxShadow: '0 2px 6px rgba(34, 197, 94, 0.35)'
                  }}>
                    ✔
                  </span>
                )}

                {item.badgeType === 'done' && (
                  <span style={{
                    marginLeft: 'auto',
                    fontSize: '11px',
                    background: '#22c55e',
                    color: '#ffffff',
                    padding: '2px 9px',
                    borderRadius: '999px',
                    fontWeight: 700,
                    letterSpacing: '0.2px',
                    flexShrink: 0,
                    boxShadow: '0 2px 6px rgba(34, 197, 94, 0.35)'
                  }}>
                    Done
                  </span>
                )}

                {item.badgeType === 'pending' && (
                  <span style={{
                    marginLeft: 'auto',
                    fontSize: '11px',
                    background: '#f59e0b',
                    color: '#ffffff',
                    padding: '2px 8px',
                    borderRadius: '999px',
                    fontWeight: 700,
                    letterSpacing: '0.2px',
                    flexShrink: 0,
                    boxShadow: '0 2px 6px rgba(245, 158, 11, 0.35)'
                  }}>
                    Pending
                  </span>
                )}

                {item.badgeType === 'count' && (
                  <span style={{
                    marginLeft: 'auto',
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    background: '#ef4444',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '11px',
                    fontWeight: 700,
                    flexShrink: 0,
                    boxShadow: '0 2px 6px rgba(239, 68, 68, 0.4)'
                  }}>
                    {item.badgeValue || '3'}
                  </span>
                )}

                {/* Active arrow indicator when no badge is displayed */}
                {active && !item.badgeType && (
                  <i 
                    className="fas fa-chevron-right" 
                    style={{ 
                      marginLeft: 'auto', 
                      fontSize: '11px', 
                      color: '#ffffff',
                      opacity: 0.95
                    }} 
                  />
                )}

                {item.locked && (
                  <span style={{
                    marginLeft: 'auto',
                    fontSize: '9.5px',
                    background: 'rgba(255, 255, 255, 0.1)',
                    color: '#94a3b8',
                    padding: '1px 7px',
                    borderRadius: '12px',
                    fontWeight: 600
                  }}>
                    Locked
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Logout Button */}
        <div 
          onClick={handleLogout} 
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '10px', 
            padding: '8px 12px', 
            borderRadius: '11px', 
            color: '#ef4444', 
            textDecoration: 'none', 
            fontWeight: '600', 
            fontSize: '13px', 
            transition: 'all 0.2s ease', 
            cursor: 'pointer',
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            marginTop: '10px',
            marginBottom: '4px'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.18)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
          }}
        >
          <div style={{
            width: '26px',
            height: '26px',
            borderRadius: '6px',
            background: 'rgba(239, 68, 68, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ef4444'
          }}>
            <i className="fas fa-sign-out-alt" style={{ fontSize: '12.5px' }}></i>
          </div>
          <span>Logout</span>
        </div>

        {/* Bottom Graduation Cap & Books Illustration */}
        <div style={{ marginTop: 'auto', paddingTop: '10px', textAlign: 'center', pointerEvents: 'none' }}>
          <svg width="210" height="100" viewBox="0 0 210 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Laurel leaves on left */}
            <path d="M25 80 C20 66 30 52 35 46 C34 55 38 64 45 70" fill="#22c55e" opacity="0.9"/>
            <path d="M15 88 C12 75 20 64 28 58 C25 67 30 76 35 82" fill="#16a34a" opacity="0.85"/>
            <path d="M38 74 C35 62 44 52 50 48 C48 57 52 66 56 71" fill="#4ade80" opacity="0.9"/>
            {/* Laurel leaves on right */}
            <path d="M185 80 C190 66 180 52 175 46 C176 55 172 64 165 70" fill="#22c55e" opacity="0.9"/>
            <path d="M195 88 C198 75 190 64 182 58 C185 67 180 76 175 82" fill="#16a34a" opacity="0.85"/>
            <path d="M172 74 C175 62 166 52 160 48 C162 57 158 66 154 71" fill="#4ade80" opacity="0.9"/>
            
            {/* Books Stack */}
            {/* Bottom Book (Navy/Blue) */}
            <rect x="52" y="78" width="106" height="14" rx="3" fill="#1e3a8a"/>
            <rect x="55" y="80" width="100" height="2.5" fill="#60a5fa"/>
            <rect x="55" y="84" width="100" height="6" fill="#f8fafc"/>
            <path d="M52 78 L52 92 L57 92 L57 78 Z" fill="#172554"/>

            {/* Middle Book (Orange) */}
            <rect x="58" y="67" width="94" height="12" rx="3" fill="#ea580c"/>
            <rect x="61" y="69" width="88" height="2" fill="#fb923c"/>
            <rect x="61" y="72" width="88" height="5" fill="#fef3c7"/>
            <path d="M58 67 L58 79 L63 79 L63 67 Z" fill="#c2410c"/>

            {/* Top Book (Green) */}
            <rect x="64" y="58" width="82" height="10" rx="3" fill="#15803d"/>
            <rect x="67" y="60" width="76" height="2" fill="#4ade80"/>
            <rect x="67" y="62" width="76" height="4" fill="#f0fdf4"/>

            {/* Graduation Cap */}
            {/* Skull Cap */}
            <path d="M82 50 C82 42 128 42 128 50 L125 56 C125 60 85 60 85 56 Z" fill="#0f172a"/>
            {/* Diamond top */}
            <polygon points="105,30 152,43 105,54 58,43" fill="#1e3a8a"/>
            <polygon points="105,31 149,43 105,52 61,43" fill="#2563eb"/>
            <ellipse cx="105" cy="43" rx="3.5" ry="1.8" fill="#f59e0b"/>
            {/* Tassel */}
            <path d="M105 43 Q120 46 124 57 Q126 64 127 70" stroke="#f59e0b" strokeWidth="2" fill="none"/>
            <polygon points="124,68 130,68 128,76 126,76" fill="#f59e0b"/>

            {/* Gold Stars */}
            <path d="M42 34 L44 39 L49 40 L44 42 L42 47 L40 42 L35 40 L40 39 Z" fill="#fbbf24"/>
            <path d="M168 30 L170 34 L174 35 L170 37 L168 41 L166 37 L162 35 L166 34 Z" fill="#facc15"/>
            <circle cx="95" cy="22" r="1.5" fill="#fde047"/>
            <circle cx="140" cy="24" r="1.5" fill="#fde047"/>
          </svg>
        </div>
      </nav>

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div 
          onClick={() => setIsMobileMenuOpen(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.4)',
            zIndex: 999,
            backdropFilter: 'blur(4px)'
          }}
        />
      )}

      {/* Main Content */}
      <div className="main-content-wrapper" style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        maxHeight: '100vh',
        overflowY: 'auto',
        overflowX: 'hidden',
        minWidth: 0,
        maxWidth: '100%',
        position: 'relative'
      }}>
        {/* Header */}
        <header className="header" style={{ 
          background: 'white', 
          padding: '0.8rem 2rem', 
          borderBottom: '1px solid #eef2f6', 
          position: 'sticky', 
          top: 0, 
          zIndex: 50,
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
        }}>
          <div className="header-inner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <button 
                className="menu-toggle" 
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} 
                style={{ 
                  display: 'none', 
                  background: 'none', 
                  border: 'none', 
                  fontSize: '1.3rem', 
                  color: '#1e293b', 
                  cursor: 'pointer',
                  padding: '0.4rem'
                }}
              >
                <i className="fas fa-bars"></i>
              </button>
              <div>
                <h1 style={{ fontSize: '1.18rem', fontWeight: 800, color: '#0b1a33', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {getTimeBasedGreeting()}, {applicationData?.fullName || userData.name || sessionStorage.getItem('studentName') || 'Student'} 👋
                </h1>
                <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '2px' }}>
                  Here is your profile information and exam journey details.
                </div>
              </div>
            </div>
            <div className="header-right" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              {/* Exam Alert Header Pill */}
              <button
                onClick={() => setShowExamAlertModal(true)}
                title="Click to view Examination Alert details"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 12px',
                  borderRadius: '20px',
                  background: 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)',
                  border: '1px solid #fecaca',
                  color: '#b91c1c',
                  fontWeight: '700',
                  fontSize: '12px',
                  cursor: 'pointer',
                  boxShadow: '0 1px 3px rgba(239, 68, 68, 0.12)',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-1px)';
                  e.currentTarget.style.boxShadow = '0 3px 8px rgba(239, 68, 68, 0.2)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 1px 3px rgba(239, 68, 68, 0.12)';
                }}
              >
                <span style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: '#ef4444',
                  display: 'inline-block',
                  animation: 'pulseDot 1.5s infinite'
                }} />
                <span>📢 Results &amp; Mock 2 Alert</span>
              </button>

              {/* Notification Bell with red dot */}
              <div
                onClick={() => setShowExamAlertModal(true)}
                title="View Examination Alert & Notifications"
                style={{
                  position: 'relative',
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#64748b',
                  cursor: 'pointer',
                  fontSize: '16px',
                  transition: 'background 0.2s ease'
                }}
              >
                <i className="far fa-bell" />
                <span style={{
                  position: 'absolute',
                  top: '8px',
                  right: '8px',
                  width: '7px',
                  height: '7px',
                  background: '#ef4444',
                  borderRadius: '50%',
                  border: '1.5px solid #ffffff'
                }} />
              </div>

              {/* User profile chip */}
              <div
                onClick={() => setActiveTab('profile')}
                className="user-profile"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  cursor: 'pointer',
                  padding: '4px 8px',
                  borderRadius: '10px',
                  transition: 'background 0.2s ease'
                }}
              >
                {avatarPhotoSrc && !profilePhotoLoadFailed ? (
                  <img
                    src={avatarPhotoSrc}
                    alt="Student"
                    onError={() => setProfilePhotoLoadFailed(true)}
                    className="user-avatar"
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: '2px solid #e2e8f0'
                    }}
                  />
                ) : (
                  <div className="user-avatar" style={{
                    width: '38px',
                    height: '38px',
                    background: 'linear-gradient(135deg, #2563eb, #3b82f6)',
                    color: 'white',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: '700',
                    fontSize: '0.9rem'
                  }}>
                    {((applicationData?.fullName || userData.name || sessionStorage.getItem('studentName') || 'S')).charAt(0).toUpperCase()}
                  </div>
                )}
                <div style={{ textAlign: 'left', lineHeight: 1.25 }}>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#0b1a33' }}>
                    {applicationData?.fullName || userData.name || sessionStorage.getItem('studentName') || 'Student'}
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>
                    Reg No: {applicationData?.registrationId || userData.registrationId || sessionStorage.getItem('registrationId') || 'Pending'}
                  </div>
                </div>
                <i className="fas fa-chevron-down" style={{ fontSize: '10px', color: '#94a3b8', marginLeft: '2px' }} />
              </div>
            </div>
          </div>
        </header>

        {/* Scrolling Alert Marquee Ticker */}
        <div
          className="dashboard-marquee-container"
          style={{
            background: 'linear-gradient(90deg, #051438 0%, #0d286d 50%, #051438 100%)',
            borderBottom: '1px solid rgba(59, 130, 246, 0.35)',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.12)',
            overflow: 'hidden',
            position: 'relative',
            zIndex: 10,
            display: 'flex',
            alignItems: 'center',
            padding: '8px 16px',
            gap: '12px',
            width: '100%',
            maxWidth: '100%',
            boxSizing: 'border-box',
            minWidth: 0
          }}
        >
          {/* Left Fixed Ticker Badge */}
          <button
            type="button"
            onClick={() => setShowExamAlertModal(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 10px',
              borderRadius: '20px',
              background: 'linear-gradient(135deg, #ef4444, #dc2626)',
              border: 'none',
              color: '#ffffff',
              fontSize: '11px',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.6px',
              cursor: 'pointer',
              flexShrink: 0,
              boxShadow: '0 2px 6px rgba(239, 68, 68, 0.4)'
            }}
            title="Click to view full updates"
          >
            <span style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              background: '#ffffff',
              animation: 'pulseAlertDot 1.5s infinite'
            }} />
            <span>ALERTS</span>
          </button>

          {/* Marquee Viewport */}
          <div
            style={{
              flex: 1,
              overflow: 'hidden',
              whiteSpace: 'nowrap',
              position: 'relative',
              minWidth: 0,
              width: 0
            }}
          >
            <div
              className="student-dashboard-marquee"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '2.5rem',
                animation: 'dashboardMarqueeScroll 35s linear infinite',
                fontSize: '13px',
                color: '#e2e8f0',
                cursor: 'pointer'
              }}
              onClick={() => setShowExamAlertModal(true)}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '15px' }}>🏆</span>
                <strong style={{ color: '#4ade80' }}>Results Released:</strong>
                <span>GTST+ Mock Exam 1 results are officially out! Click to view your scorecard, attempted/unattempted count, correct answers &amp; mistake review.</span>
              </span>

              <span style={{ color: '#fbbf24', fontWeight: 800 }}>★</span>

              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '15px' }}>🚀</span>
                <strong style={{ color: '#38bdf8' }}>Final Exam:</strong>
                <span>Scheduled for <strong>Sunday, 20 December 2026 (10:00 AM – 11:00 AM IST)</strong>. Online proctored assessment. Live countdown timer active!</span>
              </span>

              <span style={{ color: '#fbbf24', fontWeight: 800 }}>★</span>

              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '15px' }}>🏆</span>
                <strong style={{ color: '#4ade80' }}>Results Released:</strong>
                <span>GTST+ Mock Exam 1 results are officially out! Click to view your scorecard, attempted/unattempted count, correct answers &amp; mistake review.</span>
              </span>

              <span style={{ color: '#fbbf24', fontWeight: 800 }}>★</span>

              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '15px' }}>🚀</span>
                <strong style={{ color: '#38bdf8' }}>Final Exam:</strong>
                <span>Scheduled for <strong>Sunday, 20 December 2026 (10:00 AM – 11:00 AM IST)</strong>. Online proctored assessment. Live countdown timer active!</span>
              </span>
            </div>
          </div>

          {/* Quick Action Pills on right */}
          <div className="dashboard-marquee-buttons" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => setActiveTab('examresult')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '4px 10px',
                borderRadius: '6px',
                background: '#22c55e',
                color: '#052e16',
                border: 'none',
                fontSize: '11.5px',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(34, 197, 94, 0.3)'
              }}
            >
              <i className="fas fa-chart-bar" style={{ fontSize: '10px' }} />
              <span>Results</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('onlineexam')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '4px 10px',
                borderRadius: '6px',
                background: '#2563eb',
                color: '#ffffff',
                border: 'none',
                fontSize: '11.5px',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(37, 99, 235, 0.3)'
              }}
            >
              <i className="fas fa-desktop" style={{ fontSize: '10px' }} />
              <span>Final Exam</span>
            </button>
          </div>
        </div>

        {/* Page Content */}
        <main className="page-wrapper" style={{ padding: '2rem 2rem 1rem', flex: 1, width: '100%', boxSizing: 'border-box', minWidth: 0 }}>
          {renderActiveTabContent()}
        </main>

        {/* Footer */}
        <footer className="footer" style={{ 
          background: 'white', 
          borderTop: '1px solid #eef2f6', 
          padding: '1rem 2rem', 
          marginTop: '1.5rem'
        }}>
          <div className="footer-inner" style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            fontSize: '0.75rem', 
            color: '#94a3b8', 
            flexWrap: 'wrap', 
            gap: '0.5rem'
          }}>
            <span>&copy; 2026 Give Laurels Foundation of India. All rights reserved.</span>
            <div className="footer-links" style={{ display: 'flex', gap: '1.5rem' }}>
              <Link to="/privacy-policy" style={{ color: '#94a3b8', textDecoration: 'none', transition: 'color 0.2s ease' }}>Privacy Policy</Link>
              <Link to="/terms-and-conditions" style={{ color: '#94a3b8', textDecoration: 'none', transition: 'color 0.2s ease' }}>Terms of Service</Link>
              <Link to="/contact-us" style={{ color: '#94a3b8', textDecoration: 'none', transition: 'color 0.2s ease' }}>Contact Us</Link>
              {/* No standalone Help page exists yet - Contact Us is the real
                  support destination, so "Help" points there instead of a
                  dead "#" link. */}
              <Link to="/contact-us" style={{ color: '#94a3b8', textDecoration: 'none', transition: 'color 0.2s ease' }}>Help</Link>
            </div>
          </div>
        </footer>
      </div>

      {/* ======================================================== */}
      {/* EXAM ANNOUNCEMENT POPUP MODAL (RESULTS RELEASED & MOCK 2) */}
      {/* ======================================================== */}
      {showExamAlertModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(5, 14, 38, 0.82)',
            backdropFilter: 'blur(7px)',
            WebkitBackdropFilter: 'blur(7px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: '16px',
            animation: 'fadeInAlert 0.2s ease-out'
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              handleDismissExamAlert();
            }
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              maxWidth: '620px',
              width: '100%',
              overflow: 'hidden',
              boxShadow: '0 25px 60px -15px rgba(5, 20, 56, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.15)',
              animation: 'modalPopIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
              position: 'relative'
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                background: 'linear-gradient(135deg, #051438 0%, #0d286d 60%, #1e40af 100%)',
                color: '#ffffff',
                padding: '22px 24px 20px',
                position: 'relative'
              }}
            >
              {/* Close button */}
              <button
                onClick={handleDismissExamAlert}
                title="Close"
                style={{
                  position: 'absolute',
                  top: '16px',
                  right: '16px',
                  background: 'rgba(255, 255, 255, 0.15)',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  cursor: 'pointer',
                  fontSize: '15px',
                  transition: 'background 0.2s ease'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)'}
              >
                ✕
              </button>

              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(34, 197, 94, 0.22)', border: '1px solid rgba(74, 222, 128, 0.45)', padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: '800', letterSpacing: '0.6px', textTransform: 'uppercase', marginBottom: '10px', color: '#bbf7d0' }}>
                <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#4ade80', display: 'inline-block', boxShadow: '0 0 8px #4ade80' }} />
                OFFICIAL ANNOUNCEMENTS · RESULTS &amp; MOCK 2
              </div>

              <h2 style={{ margin: '0 0 6px 0', fontSize: '21px', fontWeight: '800', letterSpacing: '-0.3px', color: '#ffffff' }}>
                GTST+ Previous Mock Exam 2 Results &amp; Final Exam
              </h2>
              <p style={{ margin: 0, fontSize: '13px', color: '#93c5fd', lineHeight: '1.4' }}>
                Important updates regarding your Mock 1 scorecard evaluation and the upcoming Mock 2 exam.
              </p>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '22px 24px', maxHeight: '68vh', overflowY: 'auto' }}>
              {/* Card 1: Results Released */}
              <div
                style={{
                  background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)',
                  border: '1.5px solid #86efac',
                  borderRadius: '14px',
                  padding: '16px 18px',
                  marginBottom: '16px',
                  boxShadow: '0 3px 10px rgba(34, 197, 94, 0.08)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', marginBottom: '8px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#22c55e', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '19px', flexShrink: 0, boxShadow: '0 4px 10px rgba(34, 197, 94, 0.3)' }}>
                      🏆
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', fontWeight: '800', color: '#15803d', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        NEW RELEASE
                      </div>
                      <div style={{ fontSize: '16px', fontWeight: '800', color: '#14532d' }}>
                        Previous GTST+ Mock-2 Results Officially Released
                      </div>
                    </div>
                  </div>
                  <span style={{ background: '#dcfce7', color: '#15803d', fontSize: '11px', fontWeight: '800', padding: '3px 8px', borderRadius: '6px' }}>
                    LIVE NOW
                  </span>
                </div>

                <p style={{ margin: '0 0 12px 0', fontSize: '13px', color: '#166534', lineHeight: '1.45' }}>
                  Your previous GTST+ Mock-2 exam evaluation is complete! You can review your total marks, 4-subject breakdown (English, Science, Maths, Reasoning), state rank, percentile, proctoring violations summary, and complete question-by-question mistake review.
                </p>

                <button
                  type="button"
                  onClick={handleGoToResultsFromAlert}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '9px 18px',
                    borderRadius: '9px',
                    background: '#16a34a',
                    color: '#ffffff',
                    border: 'none',
                    fontWeight: '700',
                    fontSize: '13px',
                    cursor: 'pointer',
                    boxShadow: '0 3px 10px rgba(22, 163, 74, 0.28)',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = '#15803d'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = '#16a34a'; e.currentTarget.style.transform = 'translateY(0)'; }}
                >
                  <i className="fas fa-chart-bar" />
                  <span>View Previous Mock-2 Results &amp; Mistakes Review</span>
                  <i className="fas fa-arrow-right" style={{ fontSize: '11px' }} />
                </button>
              </div>

              {/* Card 2: Upcoming Final Exam */}
              <div
                style={{
                  background: 'linear-gradient(135deg, #f0f7ff 0%, #eff6ff 100%)',
                  border: '1.5px solid #93c5fd',
                  borderRadius: '14px',
                  padding: '16px 18px',
                  marginBottom: '10px',
                  boxShadow: '0 3px 10px rgba(37, 99, 235, 0.08)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', marginBottom: '8px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#2563eb', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '19px', flexShrink: 0, boxShadow: '0 4px 10px rgba(37, 99, 235, 0.3)' }}>
                      🚀
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', fontWeight: '800', color: '#1d4ed8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        UPCOMING ASSESSMENT
                      </div>
                      <div style={{ fontSize: '16px', fontWeight: '800', color: '#1e3a8a' }}>
                        Final Exam — 20 December 2026
                      </div>
                    </div>
                  </div>
                  <span style={{ background: '#dbeafe', color: '#1e40af', fontSize: '11px', fontWeight: '800', padding: '3px 8px', borderRadius: '6px' }}>
                    PROCTORED
                  </span>
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: '8px',
                  marginBottom: '10px'
                }}>
                  <div style={{ background: '#ffffff', border: '1px solid #bfdbfe', borderRadius: '8px', padding: '8px 12px' }}>
                    <div style={{ fontSize: '10.5px', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>📅 Exam Date</div>
                    <div style={{ fontSize: '13.5px', color: '#0f172a', fontWeight: '800', marginTop: '2px' }}>Sunday, 20 Dec 2026</div>
                  </div>
                  <div style={{ background: '#ffffff', border: '1px solid #bfdbfe', borderRadius: '8px', padding: '8px 12px' }}>
                    <div style={{ fontSize: '10.5px', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>📝 Questions / Time</div>
                    <div style={{ fontSize: '13.5px', color: '#15803d', fontWeight: '800', marginTop: '2px' }}>60 Questions / 60 Min</div>
                  </div>
                </div>

                {/* Session Timetable Breakdown */}
                <div style={{
                  background: '#ffffff',
                  border: '1px solid #bfdbfe',
                  borderRadius: '10px',
                  padding: '10px 12px',
                  marginBottom: '12px',
                  fontSize: '12px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', paddingBottom: '5px', borderBottom: '1px dashed #e2e8f0' }}>
                    <span style={{ color: '#1e40af', fontWeight: 800 }}>☀️ Morning Session</span>
                    <span style={{ color: '#334155', fontWeight: 600 }}>6th (10–11 AM) &bull; 7th (12–1 PM)</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#7e22ce', fontWeight: 800 }}>🌤️ Afternoon Session</span>
                    <span style={{ color: '#334155', fontWeight: 600 }}>8th (2–3 PM) &bull; 9th (4–5 PM)</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleGoToOnlineExamFromAlert}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '9px 18px',
                    borderRadius: '9px',
                    background: '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    fontWeight: '700',
                    fontSize: '13px',
                    cursor: 'pointer',
                    boxShadow: '0 3px 10px rgba(37, 99, 235, 0.28)',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = '#1d4ed8'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = '#2563eb'; e.currentTarget.style.transform = 'translateY(0)'; }}
                >
                  <i className="fas fa-desktop" />
                  <span>Go to Final Exam &amp; Live Timer</span>
                  <i className="fas fa-arrow-right" style={{ fontSize: '11px' }} />
                </button>
              </div>
            </div>

            {/* Modal Footer / CTAs */}
            <div
              style={{
                background: '#f8fafc',
                borderTop: '1px solid #e2e8f0',
                padding: '14px 24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap'
              }}
            >
              <button
                onClick={handleGoToResultsFromAlert}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  color: '#15803d',
                  fontWeight: '700',
                  fontSize: '12.5px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'border-color 0.2s ease'
                }}
                onMouseEnter={(e) => e.currentTarget.style.borderColor = '#16a34a'}
                onMouseLeave={(e) => e.currentTarget.style.borderColor = '#cbd5e1'}
              >
                📊 View Results &amp; Mistakes
              </button>

              <button
                onClick={handleDismissExamAlert}
                style={{
                  padding: '8px 18px',
                  borderRadius: '8px',
                  background: '#e2e8f0',
                  border: 'none',
                  color: '#334155',
                  fontWeight: '700',
                  fontSize: '12.5px',
                  cursor: 'pointer',
                  transition: 'background 0.2s ease'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = '#cbd5e1'}
                onMouseLeave={(e) => e.currentTarget.style.background = '#e2e8f0'}
              >
                Dismiss Announcement
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes pulseAlertDot {
          0%, 100% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.35);
            opacity: 0.6;
          }
        }
        @keyframes dashboardMarqueeScroll {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(-50%);
          }
        }
        .student-dashboard-marquee:hover {
          animation-play-state: paused !important;
        }
        @keyframes fadeInAlert {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes modalPopIn {
          from {
            opacity: 0;
            transform: scale(0.92) translateY(12px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        @keyframes pulseDot {
          0%, 100% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.3);
            opacity: 0.5;
          }
        }
        @keyframes slideIn {
          from { transform: translateX(-100%); }
          to { transform: translateX(0); }
        }
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0%); opacity: 1; }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        
        /* Custom sleek scrollbar for sidebar & main content */
        .sidebar-nav::-webkit-scrollbar {
          width: 4px;
        }
        .sidebar-nav::-webkit-scrollbar-track {
          background: transparent;
        }
        .sidebar-nav::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.15);
          border-radius: 4px;
        }
        .main-content-wrapper::-webkit-scrollbar {
          width: 6px;
        }
        .main-content-wrapper::-webkit-scrollbar-track {
          background: #f1f5f9;
        }
        .main-content-wrapper::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 4px;
        }
        .main-content-wrapper::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }

        /* Default (Laptop & Desktop >= 1025px) */
        .student-dashboard-root {
          height: 100vh !important;
          max-height: 100vh !important;
          overflow: hidden !important;
        }
        .banner-illustration-box {
          display: block;
        }
        .dashboard-marquee-buttons {
          display: flex;
        }

        /* Tablet ("Tab" devices: 769px to 1024px) */
        @media (min-width: 769px) and (max-width: 1024px) {
          .sidebar-nav {
            width: 220px !important;
            padding: 14px 8px 12px !important;
          }
          .sidebar-brand {
            margin-bottom: 0.5rem !important;
            padding-bottom: 0.5rem !important;
          }
          .sidebar-brand img {
            width: 42px !important;
            height: 42px !important;
          }
          .header {
            padding: 0.7rem 1.25rem !important;
          }
          .page-wrapper {
            padding: 1.25rem 1.25rem 1rem !important;
          }
          .banner-illustration-box {
            display: none !important;
          }
          .dashboard-banner-card {
            padding: 20px 24px !important;
          }
          .dashboard-content-card {
            padding: 24px 20px !important;
          }
          .profile-info-grid {
            grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)) !important;
          }
          .online-exam-details-grid-3 {
            grid-template-columns: 1fr 1fr 1fr !important;
          }
        }

        /* Mobile (<= 768px) */
        @media (max-width: 768px) {
          .sidebar-nav {
            display: ${isMobileMenuOpen ? 'flex' : 'none'} !important;
            position: fixed !important;
            top: 0;
            left: 0;
            z-index: 1000;
            width: 82vw;
            max-width: 290px;
            height: 100vh;
            box-shadow: 4px 0 25px rgba(0,0,0,0.35);
            animation: slideIn 0.25s ease;
          }
          .menu-toggle {
            display: inline-flex !important;
          }
          .page-wrapper {
            padding: 0.85rem 0.65rem !important;
          }
          .header {
            padding: 0.6rem 0.85rem !important;
          }
          .header-inner {
            flex-wrap: wrap;
            gap: 0.5rem;
          }
          .header h1 {
            font-size: 1.05rem !important;
          }
          .header-right {
            gap: 0.5rem !important;
          }
          .dashboard-marquee-container {
            padding: 6px 10px !important;
            font-size: 11.5px !important;
          }
          .dashboard-marquee-buttons {
            display: none !important;
          }
          .banner-illustration-box {
            display: none !important;
          }
          .dashboard-banner-card {
            padding: 16px 16px !important;
            flex-direction: column !important;
            align-items: flex-start !important;
            gap: 12px !important;
          }
          .dashboard-banner-card h1 {
            font-size: 20px !important;
          }
          .dashboard-content-card {
            padding: 18px 14px !important;
          }
          .profile-info-grid {
            grid-template-columns: 1fr !important;
            gap: 12px !important;
          }
          .online-exam-details-grid-3,
          .online-exam-details-grid-2 {
            grid-template-columns: 1fr !important;
            gap: 12px !important;
          }
          .online-exam-details-grid-3 > div,
          .online-exam-details-grid-2 > div {
            border-left: none !important;
            padding-left: 0 !important;
          }
          .countdown-unit-box {
            min-width: 46px !important;
            padding: 6px 8px !important;
          }
          .countdown-digit {
            font-size: 20px !important;
          }
          .countdown-label {
            font-size: 8.5px !important;
          }
          .start-exam-btn {
            width: 100% !important;
            max-width: 100% !important;
            padding: 12px 18px !important;
            font-size: 14px !important;
          }
          .footer {
            padding: 0.85rem !important;
          }
          .footer-inner {
            flex-direction: column;
            align-items: flex-start !important;
            gap: 0.4rem !important;
          }
          .footer-links {
            flex-wrap: wrap;
            gap: 0.8rem !important;
          }
          .dash-grid-2col {
            grid-template-columns: 1fr !important;
          }
          .dash-stats-grid {
            grid-template-columns: 1fr 1fr !important;
          }
        }

        /* Extra Small Mobile (<= 480px) */
        @media (max-width: 480px) {
          .user-name {
            display: none;
          }
          .user-role {
            display: none;
          }
          .user-profile {
            padding: 0.2rem !important;
          }
          .page-wrapper {
            padding: 0.6rem 0.4rem !important;
          }
          .dash-stats-grid {
            grid-template-columns: 1fr !important;
          }
          .countdown-unit-box {
            min-width: 40px !important;
            padding: 5px 6px !important;
          }
          .countdown-digit {
            font-size: 17px !important;
          }
          .countdown-label {
            font-size: 7.5px !important;
          }
        }
      `}</style>

      {/* ===== TIMETABLE IMAGE FULLSCREEN LIGHTBOX MODAL ===== */}
      {showTimetableImageModal && (
        <div
          onClick={() => setShowTimetableImageModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 999999,
            backgroundColor: 'rgba(2, 6, 23, 0.88)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'relative',
              maxWidth: '960px',
              width: '100%',
              maxHeight: '92vh',
              background: '#040d21',
              borderRadius: '20px',
              border: '2px solid rgba(96, 165, 250, 0.4)',
              boxShadow: '0 25px 60px -10px rgba(0, 0, 0, 0.95)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            <div style={{
              padding: '12px 20px',
              background: 'linear-gradient(90deg, #07173e 0%, #0c2356 100%)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid rgba(255, 255, 255, 0.15)'
            }}>
              <span style={{ fontWeight: 800, fontSize: '14.5px' }}>
                GTST+ Final Exam TIMETABLE — Sunday, 20 December 2026
              </span>
              <button
                type="button"
                onClick={() => setShowTimetableImageModal(false)}
                style={{
                  background: 'rgba(255, 255, 255, 0.15)',
                  border: 'none',
                  color: '#ffffff',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = '#ef4444'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)'; }}
              >
                ✕
              </button>
            </div>
            <div style={{ overflowY: 'auto', padding: '10px', display: 'flex', justifyContent: 'center' }}>
              <img
                src="/mock2_exam_timetable.jpg"
                alt="GTST+ Final Exam Timetable"
                style={{ width: '100%', height: 'auto', display: 'block', borderRadius: '10px' }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;