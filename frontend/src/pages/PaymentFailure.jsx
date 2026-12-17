// src/pages/PaymentFailure.jsx
import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axiosInstance from '../services/axiosConfig';
import { devLog, devWarn, devError } from '../utils/logger';

const PaymentFailure = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [errorDetails, setErrorDetails] = useState(null);
  const [countdown, setCountdown] = useState(10);

  useEffect(() => {
    // Get transaction ID from multiple sources
    let txnid = null;
    let error = null;
    // Who registered this student ('BDM' or 'STUDENT'), forwarded all the way
    // from the backend's Easebuzz-return redirect via PaymentResponseHandler.
    // See PaymentSuccess.js for the full rationale - a BDM registering a
    // student via online payment lands on this exact page on failure too,
    // and must be sent back to their own portal, not the student one, based
    // on the registration's actual registered_by_role rather than a
    // browser-storage flag that can go stale in either direction.
    let registeredByRole = 'STUDENT';

    devLog('🔍 Full URL:', window.location.href);
    devLog('🔍 Location:', location);

    // 1. For HashRouter, check the hash
    const hash = location.hash;
    if (hash && hash.includes('?')) {
      const hashParts = hash.split('?');
      const hashParams = new URLSearchParams(hashParts[1]);
      txnid = hashParams.get('txnid') || txnid;
      error = hashParams.get('error') || error;
      registeredByRole = hashParams.get('registeredByRole') || registeredByRole;
      devLog('📌 From hash params:', { txnid, error });
    }

    // 2. Also check regular search params
    if (!txnid) {
      const params = new URLSearchParams(location.search);
      txnid = params.get('txnid');
      error = params.get('error') || 'Payment was not completed';
      registeredByRole = params.get('registeredByRole') || registeredByRole;
      devLog('📌 From search params:', { txnid, error });
    }

    // 3. Try to get from session storage
    if (!txnid) {
      txnid = sessionStorage.getItem('lastTxnId');
    }

    devLog('🔍 Final extracted values:');
    devLog('📍 txnid:', txnid);
    devLog('📍 error:', error);

    setErrorDetails({ txnid, error, registeredByRole });

    // Log failure for tracking
    if (txnid) {
      axiosInstance.post('/payment/failure-log', {
        txnid,
        error,
        timestamp: new Date().toISOString()
      }).catch(err => devError('Failed to log payment failure:', err));
    }

    // Clear session data
    sessionStorage.removeItem('lastTxnId');
    sessionStorage.removeItem('paymentStatus');

    // Start countdown for auto-redirect. navigate() must NOT be called from
    // inside a setState updater function (setCountdown(prev => ...)) - React
    // treats updater functions as pure and can invoke them outside the
    // normal commit flow, which is what triggered "Cannot update a
    // component (BrowserRouter) while rendering a different component
    // (PaymentFailure)". Track the remaining ticks in a plain closure
    // variable instead, and call navigate() as an ordinary statement in the
    // interval callback rather than inside a functional state update.
    let ticksLeft = 10;
    const timer = setInterval(() => {
      ticksLeft -= 1;
      setCountdown(ticksLeft);
      if (ticksLeft <= 0) {
        clearInterval(timer);
        navigate(registeredByRole === 'BDM' ? '/bdm/dashboard' : `/student/dashboard?payment=failure&txnid=${encodeURIComponent(txnid || '')}`, { replace: true });
      }
    }, 1000);

    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location, navigate]);

  // See PaymentSuccess.js for the full rationale - driven by the
  // registration's own registered_by_role, not browser-storage flags.
  const isBdmSession = errorDetails?.registeredByRole === 'BDM';

  const goToRegistration = () => {
    navigate(isBdmSession ? '/bdm/dashboard' : `/student/dashboard?payment=failure&txnid=${encodeURIComponent(errorDetails?.txnid || '')}`, { replace: true });
  };

  // Failed payments should land the student back on their dashboard, not the
  // public Home page - they're mid-registration, not a first-time visitor.
  // A BDM instead goes back to their own dashboard (see PaymentSuccess.js).
  const goToDashboard = () => {
    navigate(isBdmSession ? '/bdm/dashboard' : '/student/dashboard', { replace: true });
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #f8fafc 0%, #eef2f7 100%)',
      padding: '20px'
    }}>
      <div style={{
        background: 'white',
        padding: '40px',
        borderRadius: '20px',
        boxShadow: '0 24px 60px rgba(0,0,0,0.25)',
        maxWidth: '500px',
        width: '100%',
        textAlign: 'center',
        animation: 'popIn 0.35s ease'
      }}>
        <style>{`@keyframes popIn { from { transform: scale(0.8); opacity: 0 } to { transform: scale(1); opacity: 1 } }`}</style>
        <div style={{
          width: '86px', height: '86px', margin: '0 auto 18px', borderRadius: '50%',
          background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '44px'
        }}>❌</div>
        <h2 style={{ color: '#d32f2f', marginBottom: '10px' }}>Payment Failed</h2>
        <p style={{ color: '#64748b' }}>
          {errorDetails?.error || 'We could not process your payment. Please try again.'}
        </p>
        {errorDetails?.txnid && (
          <p style={{ fontSize: '12px', color: '#94a3b8' }}>
            Transaction ID: {errorDetails.txnid}
          </p>
        )}
        <p style={{ 
          color: '#1a237e', 
          fontWeight: '600', 
          marginTop: '15px',
          fontSize: '14px'
        }}>
          ⏳ Redirecting to your dashboard in {countdown} seconds...
        </p>
        <div style={{
          marginTop: '25px',
          display: 'flex',
          gap: '12px',
          justifyContent: 'center',
          flexWrap: 'wrap'
        }}>
          <button
            onClick={goToRegistration}
            style={{
              padding: '12px 30px',
              background: 'linear-gradient(135deg, #1a237e, #283593)',
              color: 'white',
              border: 'none',
              borderRadius: '30px',
              cursor: 'pointer',
              fontWeight: '600'
            }}
          >
            🔄 Try Again
          </button>
          <button
            onClick={goToDashboard}
            style={{
              padding: '12px 30px',
              background: '#64748b',
              color: 'white',
              border: 'none',
              borderRadius: '30px',
              cursor: 'pointer',
              fontWeight: '600'
            }}
          >
            📊 Go to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};

export default PaymentFailure;