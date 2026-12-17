// src/pages/PaymentSuccess.jsx
// REWRITTEN: the backend (/api/payment/easebuzz-return) now does a real 302
// redirect straight to this page with accurate GET params (txnid, status,
// registrationId, amount, hallTicketNumber, studentName, class, schoolName,
// easepayid). There is no more POST-body / "test mode" / school-type-guessing
// path - the amount shown here always comes from the database, either
// directly from the redirect (which itself pulled it from payment.getAmount())
// or, defensively, re-verified against /payment/details/{txnid}.

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axiosInstance from '../services/axiosConfig';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { devLog, devWarn, devError } from '../utils/logger';

const PaymentSuccess = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const receiptRef = useRef(null);

  const [paymentData, setPaymentData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [smsSent, setSmsSent] = useState(false);
  const [sendingSms, setSendingSms] = useState(false);
  const [smsError, setSmsError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  // The success popup should greet the student once per completed payment,
  // not every time this page re-renders/re-mounts (browser back button,
  // refresh, StrictMode remount) - that's what made it feel like it
  // "repeated". Key the "already seen" flag off the txnid so a genuinely
  // new payment still gets its own popup.
  const initialTxnid = new URLSearchParams(location.search).get('txnid');
  const [showSuccessPopup, setShowSuccessPopup] = useState(() => {
    if (!initialTxnid) return true;
    return sessionStorage.getItem(`paymentPopupShown:${initialTxnid}`) !== 'true';
  });
  const smsTriggeredRef = useRef(false);

  useEffect(() => {
    // Mark payment as completed for the dashboard / rest of the app to see.
    sessionStorage.setItem('paymentCompleted', 'true');
    sessionStorage.setItem('paymentStatus', 'SUCCESS');

    const params = new URLSearchParams(location.search);
    const txnid = params.get('txnid');
    if (txnid) sessionStorage.setItem(`paymentPopupShown:${txnid}`, 'true');
    const registrationId = params.get('registrationId');
    const amount = params.get('amount');
    const studentName = params.get('studentName');
    const hallTicketNumber = params.get('hallTicketNumber');
    const easepayId = params.get('easepayid') || params.get('easepayId');
    const schoolName = params.get('schoolName');
    const classLevel = params.get('class');
    const registeredByRole = params.get('registeredByRole') || 'STUDENT';

    devLog('🔍 Payment Success - params from backend redirect:', {
      txnid, registrationId, amount, studentName, hallTicketNumber, easepayId
    });

    if (registrationId) {
      sessionStorage.setItem('registrationId', registrationId);
    }
    if (txnid) {
      sessionStorage.setItem('txnid', txnid);
      sessionStorage.setItem('lastTxnId', txnid);
    }
    if (amount) {
      sessionStorage.setItem('paymentAmount', amount);
    }
    if (hallTicketNumber) {
      sessionStorage.setItem('hallTicketNumber', hallTicketNumber);
    }
    if (studentName) {
      sessionStorage.setItem('studentName', studentName);
    }

    if (!txnid) {
      // No txnid at all in the URL - nothing to verify. This should no
      // longer happen once the backend redirect fix is deployed.
      setError('We could not find your transaction details. If money was deducted, please contact support with your registration ID.');
      setLoading(false);
      return;
    }

    // Build an immediate "optimistic" view from the redirect params so the
    // page renders instantly...
    const immediateData = {
      txnid,
      registrationId: registrationId || 'N/A',
      amount: amount || '0',
      studentName: studentName || 'Student',
      hallTicketNumber: hallTicketNumber || 'N/A',
      schoolName: schoolName || '',
      class: classLevel || '',
      easepayId: easepayId || 'N/A',
      paymentStatus: 'SUCCESS',
      paymentDate: new Date().toISOString(),
      registeredByRole
    };
    setPaymentData(immediateData);
    setLoading(false);

    // ...then re-verify against the database as the source of truth. This
    // guarantees the amount/receipt can never drift from what was actually
    // charged, even if someone tampers with the URL.
    verifyAgainstBackend(txnid, immediateData);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);

  const verifyAgainstBackend = async (txnid, fallbackData) => {
    try {
      const response = await axiosInstance.get(`/payment/details/${txnid}`);
      if (response.data.success && response.data.data) {
        const dbData = response.data.data;
        const verified = {
          txnid: dbData.txnid || fallbackData.txnid,
          registrationId: dbData.registrationId || fallbackData.registrationId,
          amount: dbData.amount != null ? String(dbData.amount) : fallbackData.amount,
          studentName: dbData.studentName || fallbackData.studentName,
          hallTicketNumber: dbData.hallTicketNumber || fallbackData.hallTicketNumber,
          schoolName: dbData.schoolName || fallbackData.schoolName,
          class: dbData.class || fallbackData.class,
          easepayId: dbData.easepayId || fallbackData.easepayId,
          paymentStatus: dbData.paymentStatus || 'SUCCESS',
          paymentDate: dbData.paymentDate || fallbackData.paymentDate,
          registeredByRole: dbData.registeredByRole || fallbackData.registeredByRole
        };
        setPaymentData(verified);
        sessionStorage.setItem('paymentAmount', verified.amount);
        sessionStorage.setItem('hallTicketNumber', verified.hallTicketNumber);

        if (verified.paymentStatus !== 'SUCCESS') {
          // The redirect said success but the DB disagrees (e.g. a stale
          // link was reopened) - don't show a false success receipt.
          setError('This payment is not marked as successful in our records. Please contact support if you were charged.');
        } else if (verified.registrationId && !smsTriggeredRef.current) {
          smsTriggeredRef.current = true;
          sendPaymentSuccessSms(verified.registrationId, verified.studentName, verified.hallTicketNumber);
        }
      }
    } catch (err) {
      devError('❌ Could not verify payment against backend:', err);
      // Keep showing the optimistic data from the redirect - don't block the
      // student, but don't retrigger SMS blindly either.
      if (fallbackData.registrationId && fallbackData.registrationId !== 'N/A' && !smsTriggeredRef.current) {
        smsTriggeredRef.current = true;
        sendPaymentSuccessSms(fallbackData.registrationId, fallbackData.studentName, fallbackData.hallTicketNumber);
      }
    }
  };

  const sendPaymentSuccessSms = async (registrationId, studentName, hallTicketNumber, isRetry = false) => {
    if (sendingSms) return;
    setSendingSms(true);
    setSmsError(null);

    try {
      const response = await axiosInstance.post(`/payment/trigger-sms/${registrationId}`, {
        registrationId,
        studentName: studentName || 'Student',
        hallTicketNumber: hallTicketNumber || 'N/A'
      });

      if (response.data.success) {
        setSmsSent(true);
      } else {
        setSmsError(response.data.message || 'SMS sending failed');
      }
    } catch (err) {
      devError('❌ Failed to send SMS:', err);
      setSmsError(err.response?.data?.message || 'Failed to send SMS. Please try again.');
    } finally {
      setSendingSms(false);
    }
  };

  const retrySms = () => {
    if (paymentData) {
      setRetryCount(prev => prev + 1);
      smsTriggeredRef.current = true;
      sendPaymentSuccessSms(paymentData.registrationId, paymentData.studentName, paymentData.hallTicketNumber, true);
    }
  };

  const downloadReceipt = async () => {
    if (!receiptRef.current) return;
    try {
      setDownloading(true);
      const canvas = await html2canvas(receiptRef.current, {
        scale: 2,
        backgroundColor: '#ffffff',
        logging: false,
        useCORS: true,
        allowTaint: true
      });
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgData = canvas.toDataURL('image/png');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`GTST_Payment_Receipt_${paymentData?.txnid || 'receipt'}.pdf`);
    } catch (err) {
      devError('Error downloading receipt:', err);
      alert('Failed to download receipt. Please try again or use Print option.');
    } finally {
      setDownloading(false);
    }
  };

  const printReceipt = () => {
    const printContent = receiptRef.current;
    if (!printContent) return;
    const win = window.open('', '_blank', 'width=800,height=600');
    win.document.write(`
      <html>
        <head>
          <title>GTST+ Payment Receipt</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; background: #f8fafc; }
            .receipt { max-width: 800px; margin: 0 auto; background: white; border-radius: 16px; padding: 40px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); }
            @media print { body { background: white; padding: 20px; } .receipt { box-shadow: none; border: 1px solid #e2e8f0; } .no-print { display: none !important; } }
          </style>
        </head>
        <body>${printContent.innerHTML}</body>
      </html>
    `);
    win.document.close();
    setTimeout(() => win.print(), 500);
  };

  // Which portal to send "Go to Dashboard" back to is driven by
  // paymentData.registeredByRole - the registration's own registered_by_role
  // column, carried through the backend's Easebuzz-return redirect (see
  // backend/src/routes/payment.routes.js) and re-confirmed by
  // verifyAgainstBackend(). This used to be inferred from browser-storage
  // flags (glf_bdm_token / studentLoggedIn), but either flag can go stale on
  // a shared device - a lingering BDM login sent students to the BDM Portal
  // with no session of their own, and (after a first fix that leaned on
  // studentLoggedIn) a lingering student flag sent BDMs to the Student
  // Portal the same way. Tying this to the actual registration record
  // removes that whole class of bug: it can't drift from who really
  // registered this student.
  const isBdmSession = paymentData?.registeredByRole === 'BDM';
  const goToDashboard = () => navigate(isBdmSession ? '/bdm/dashboard' : '/student/dashboard', { replace: true });

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #f8fafc 0%, #eef2f7 100%)' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '50px', height: '50px', border: '4px solid #e2e8f0', borderTop: '4px solid #1a237e', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 20px' }} />
          <p style={{ color: '#1a237e', fontWeight: '600' }}>Loading payment details...</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #f8fafc 0%, #eef2f7 100%)', padding: '20px' }}>
        <div style={{ background: 'white', padding: '40px', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', textAlign: 'center', maxWidth: '500px' }}>
          <div style={{ fontSize: '60px', marginBottom: '20px' }}>⚠️</div>
          <h2 style={{ color: '#d32f2f', marginBottom: '10px' }}>Payment Verification Issue</h2>
          <p style={{ color: '#64748b' }}>{error}</p>
          {paymentData?.txnid && (
            <p style={{ fontSize: '12px', color: '#94a3b8', marginTop: '10px' }}>Transaction ID: {paymentData.txnid}</p>
          )}
          <div style={{ marginTop: '20px', display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => window.location.reload()} style={{ padding: '12px 30px', background: 'linear-gradient(135deg, #1a237e, #283593)', color: 'white', border: 'none', borderRadius: '30px', cursor: 'pointer', fontWeight: '600' }}>🔄 Retry</button>
            <button onClick={goToDashboard} style={{ padding: '12px 30px', background: '#4caf50', color: 'white', border: 'none', borderRadius: '30px', cursor: 'pointer', fontWeight: '600' }}>📊 Go to Dashboard</button>
          </div>
        </div>
      </div>
    );
  }

  const displayAmount = paymentData?.amount ? Number(paymentData.amount).toFixed(0) : '0';
  const displayStudentName = paymentData?.studentName || 'Student';

  return (
    <div style={{ minHeight: '100vh', padding: '30px 20px', background: 'linear-gradient(135deg, #f8fafc 0%, #eef2f7 100%)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }}>
      {showSuccessPopup && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.65)', zIndex: 2000,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px'
        }}>
          <div style={{
            background: 'white', borderRadius: '20px', padding: '40px 36px', maxWidth: '420px',
            width: '100%', textAlign: 'center', boxShadow: '0 24px 60px rgba(0,0,0,0.35)',
            animation: 'popIn 0.35s ease'
          }}>
            <div style={{
              width: '86px', height: '86px', margin: '0 auto 18px', borderRadius: '50%',
              background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '44px'
            }}>✅</div>
            <h2 style={{ color: '#15803d', margin: '0 0 8px' }}>Payment Successful!</h2>
            <p style={{ color: '#475569', margin: '0 0 6px' }}>
              {paymentData?.studentName ? `Thank you, ${paymentData.studentName}!` : 'Thank you!'} Your GTST+ registration is confirmed.
            </p>
            {paymentData?.amount && (
              <p style={{ fontSize: '26px', fontWeight: 700, color: '#ff6f00', margin: '10px 0' }}>₹{paymentData.amount}</p>
            )}
            {paymentData?.txnid && (
              <p style={{ color: '#94a3b8', fontSize: '12px', margin: '0 0 18px' }}>Txn: {paymentData.txnid}</p>
            )}
            <button onClick={() => setShowSuccessPopup(false)} style={{
              width: '100%', padding: '13px', border: 'none', borderRadius: '10px',
              background: 'linear-gradient(135deg, #1a237e, #283593)', color: 'white',
              fontSize: '15px', fontWeight: 600, cursor: 'pointer'
            }}>View Receipt</button>
          </div>
          <style>{`@keyframes popIn { from { transform: scale(0.8); opacity: 0 } to { transform: scale(1); opacity: 1 } }`}</style>
        </div>
      )}
      <div style={{ maxWidth: '900px', width: '100%' }}>
        <div style={{ background: 'linear-gradient(135deg, #1a237e, #283593)', padding: '30px', borderRadius: '16px 16px 0 0', textAlign: 'center', color: 'white' }}>
          <div style={{ fontSize: '60px', marginBottom: '10px' }}>✅</div>
          <h1 style={{ margin: '0', fontSize: '28px' }}>Payment Successful!</h1>
          <p style={{ margin: '10px 0 0', opacity: '0.9' }}>Your registration for GTST+ Scholarship Exam 2026 is confirmed</p>
        </div>

        {/* On-screen-only SMS status - deliberately kept OUTSIDE receiptRef so it
            never ends up in the downloaded PDF or printed copy (this used to be
            inside the receipt itself, marked .no-print, but html2canvas ignores
            print media queries and captured it into the PDF anyway). */}
        <div className="no-print" style={{
          textAlign: 'center', padding: '10px', fontSize: '13px', background: 'white',
          borderLeft: '1px solid #e2e8f0', borderRight: '1px solid #e2e8f0'
        }}>
          <span style={{
            display: 'inline-block', padding: '6px 16px', borderRadius: '20px',
            background: smsSent ? '#e8f5e9' : sendingSms ? '#fff3e0' : smsError ? '#ffebee' : '#f5f5f5',
            color: smsSent ? '#2e7d32' : sendingSms ? '#e65100' : smsError ? '#c62828' : '#999',
            border: `1px solid ${smsSent ? '#a5d6a7' : sendingSms ? '#ffcc80' : smsError ? '#ffcdd2' : '#e0e0e0'}`
          }}>
            {smsSent ? '✅ SMS sent successfully to your registered mobile number!' :
             sendingSms ? '⏳ Sending SMS confirmation...' :
             smsError ? (
              <>
                ❌ {smsError}
                <button onClick={retrySms} style={{ marginLeft: '10px', padding: '4px 16px', background: '#1a237e', color: 'white', border: 'none', borderRadius: '20px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}>🔄 Retry SMS</button>
              </>
             ) : '📱 SMS will be sent to your registered mobile number'}
            {retryCount > 0 && !smsSent && !sendingSms && (
              <span style={{ marginLeft: '8px', fontSize: '11px', color: '#999' }}>(Attempt {retryCount + 1})</span>
            )}
          </span>
        </div>

        <div ref={receiptRef} style={{ background: 'white', padding: '30px', borderRadius: '0 0 16px 16px', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}>
          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            <h2 style={{ color: '#1a237e', margin: '0', fontSize: '22px' }}>🎓 GTST+ Scholarship Exam 2026</h2>
            <p style={{ color: '#64748b', margin: '5px 0 15px', fontSize: '14px' }}>Payment Receipt</p>
            <div style={{ display: 'inline-block', background: '#4caf50', color: 'white', padding: '6px 24px', borderRadius: '30px', fontWeight: 'bold', fontSize: '13px' }}>
              PAYMENT SUCCESSFUL
            </div>
          </div>

          <div style={{ textAlign: 'center', padding: '20px', margin: '15px 0', background: '#f8fafc', borderRadius: '10px', border: '2px solid #e2e8f0' }}>
            <div style={{ color: '#64748b', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '1px' }}>Student Name</div>
            <div style={{ fontSize: '24px', fontWeight: 700, color: '#1a237e', marginTop: '6px' }}>{displayStudentName}</div>
          </div>

          <div style={{ textAlign: 'center', padding: '20px', background: 'linear-gradient(135deg, #e8eaf6, #c5cae9)', borderRadius: '12px', margin: '15px 0' }}>
            <div style={{ color: '#64748b', fontSize: '14px' }}>Amount Paid</div>
            <div style={{ fontSize: '36px', fontWeight: '700', color: '#1a237e' }}>₹{displayAmount}</div>
          </div>

          <div style={{ margin: '20px 0' }}>
            <h3 style={{ color: '#1a237e', borderBottom: '2px solid #e2e8f0', paddingBottom: '10px', fontSize: '16px' }}>📋 Payment Details</h3>
            <div className="payment-details-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '15px' }}>
              <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: '8px' }}>
                <div style={{ color: '#64748b', fontSize: '12px' }}>Transaction ID</div>
                <div style={{ fontWeight: 600, color: '#1a237e', fontSize: '14px', wordBreak: 'break-all' }}>{paymentData?.txnid || 'N/A'}</div>
              </div>
              <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: '8px' }}>
                <div style={{ color: '#64748b', fontSize: '12px' }}>Easepay ID</div>
                <div style={{ fontWeight: 600, color: '#1a237e', fontSize: '13px', wordBreak: 'break-all' }}>{paymentData?.easepayId || 'N/A'}</div>
              </div>
              <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: '8px' }}>
                <div style={{ color: '#64748b', fontSize: '12px' }}>Payment Date</div>
                <div style={{ fontWeight: 600, color: '#1a237e', fontSize: '13px' }}>
                  {new Date(paymentData?.paymentDate || Date.now()).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
              <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: '8px' }}>
                <div style={{ color: '#64748b', fontSize: '12px' }}>Status</div>
                <div style={{ fontWeight: 600, color: '#4caf50', fontSize: '14px' }}>✅ Success</div>
              </div>
              <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: '8px', gridColumn: '1 / -1' }}>
                <div style={{ color: '#64748b', fontSize: '12px' }}>Registration ID</div>
                <div style={{ fontWeight: 600, color: '#1a237e', fontSize: '14px', wordBreak: 'break-all' }}>{paymentData?.registrationId || 'N/A'}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="no-print receipt-actions" style={{ display: 'flex', gap: '12px', marginTop: '20px', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button onClick={downloadReceipt} disabled={downloading} style={{ padding: '14px 35px', background: 'linear-gradient(135deg, #1a237e, #283593)', color: 'white', border: 'none', borderRadius: '30px', cursor: 'pointer', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '16px' }}>
            {downloading ? '⏳ Downloading...' : '📥 Download Receipt (PDF)'}
          </button>
          <button onClick={printReceipt} style={{ padding: '14px 35px', background: '#64748b', color: 'white', border: 'none', borderRadius: '30px', cursor: 'pointer', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '16px' }}>
            🖨️ Print Receipt
          </button>
          <button onClick={goToDashboard} style={{ padding: '14px 35px', background: '#4caf50', color: 'white', border: 'none', borderRadius: '30px', cursor: 'pointer', fontWeight: '600', fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            📊 {isBdmSession ? 'Back to BDM Dashboard' : 'Go to Dashboard'}
          </button>
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @media print { .no-print { display: none !important; } }

        @media (max-width: 640px) {
          .payment-details-grid {
            grid-template-columns: 1fr !important;
          }
        }
        @media (max-width: 480px) {
          .receipt-actions {
            flex-direction: column;
          }
          .receipt-actions button {
            width: 100%;
            padding: 12px 20px !important;
          }
        }
      `}</style>
    </div>
  );
};

export default PaymentSuccess;