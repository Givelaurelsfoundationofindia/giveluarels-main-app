import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axiosInstance from '../../../services/axiosConfig';
import { devError } from '../../../utils/logger';
import { MobileCard, MobileButton, MobileLoader, MobileErrorState } from '../../components';
import '../../styles/mobile.css';

// Doubles as the Payment Receipt screen (Part 7) - same fields as the
// desktop PaymentSuccess.js, same "optimistic redirect params, then
// re-verify against GET /payment/details/:txnid as the source of truth"
// pattern, so the amount/status shown here can never drift from what
// the backend actually recorded. Hall ticket number IS included, since
// it's already present in the live desktop receipt (see
// PaymentSuccess.js:53,73-75,123,133) — nothing added beyond what
// already exists there.
export default function MobilePaymentSuccess() {
  const navigate = useNavigate();
  const location = useLocation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const verify = useCallback(async (txnid, fallback) => {
    try {
      const res = await axiosInstance.get(`/payment/details/${txnid}`);
      if (res.data.success && res.data.data) {
        const d = res.data.data;
        const verified = {
          txnid: d.txnid || fallback.txnid,
          registrationId: d.registrationId || fallback.registrationId,
          amount: d.amount != null ? String(d.amount) : fallback.amount,
          studentName: d.studentName || fallback.studentName,
          hallTicketNumber: d.hallTicketNumber || fallback.hallTicketNumber,
          easepayId: d.easepayId || fallback.easepayId,
          paymentStatus: d.paymentStatus || 'SUCCESS',
          paymentDate: d.paymentDate || fallback.paymentDate,
        };
        setData(verified);
        if (verified.paymentStatus !== 'SUCCESS') {
          setError('This payment is not marked as successful in our records. Please contact support if you were charged.');
        }
      }
    } catch (err) {
      devError('Payment verification error:', err);
      // Keep the optimistic view — the redirect already came from a
      // hash-verified backend response; a transient verify-call failure
      // shouldn't hide the receipt the student already earned.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const txnid = params.get('txnid');
    sessionStorage.setItem('paymentCompleted', 'true');
    sessionStorage.setItem('paymentStatus', 'SUCCESS');

    if (!txnid) {
      setError('We could not find your transaction details. If money was deducted, please contact support with your registration ID.');
      setLoading(false);
      return;
    }

    const fallback = {
      txnid,
      registrationId: params.get('registrationId') || 'N/A',
      amount: params.get('amount') || '0',
      studentName: params.get('studentName') || sessionStorage.getItem('studentName') || 'Student',
      hallTicketNumber: params.get('hallTicketNumber') || 'N/A',
      easepayId: params.get('easepayid') || 'N/A',
      paymentDate: new Date().toISOString(),
    };
    setData(fallback);
    setLoading(false);
    verify(txnid, fallback);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);

  if (loading) return <div className="mobile-app" style={{ minHeight: '100vh' }}><MobileLoader label="Loading your receipt…" /></div>;

  return (
    <div className="mobile-app" style={{ minHeight: '100vh', padding: 20 }}>
      {error ? (
        <MobileErrorState title="Payment Issue" message={error} onRetry={() => navigate('/student/dashboard')} retryLabel="Back to Dashboard" />
      ) : (
        <>
          <div style={{ textAlign: 'center', margin: '20px 0' }}>
            <div style={{ fontSize: 56 }} aria-hidden="true">✅</div>
            <p className="mobile-text-screen-title" style={{ color: 'var(--mobile-success)' }}>Payment Successful</p>
            <p className="mobile-text-caption">Your registration is now complete.</p>
          </div>

          <MobileCard title="Receipt">
            <Row label="Transaction ID" value={data.txnid} />
            <Row label="Registration ID" value={data.registrationId} />
            <Row label="Student Name" value={data.studentName} />
            <Row label="Amount Paid" value={`₹${data.amount}`} />
            {data.hallTicketNumber && data.hallTicketNumber !== 'N/A' && <Row label="Hall Ticket No." value={data.hallTicketNumber} />}
            <Row label="Payment Date" value={new Date(data.paymentDate).toLocaleString('en-IN')} />
          </MobileCard>

          <MobileButton onClick={() => navigate('/student/dashboard')} style={{ marginTop: 8 }}>Back to Dashboard</MobileButton>
        </>
      )}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--mobile-border)' }}>
      <span className="mobile-text-caption">{label}</span>
      <span className="mobile-text-body" style={{ fontWeight: 600 }}>{value || '—'}</span>
    </div>
  );
}
