import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { MobileButton, MobileCard } from '../../components';
import '../../styles/mobile.css';

// Mirrors PaymentFailure.js: clears the stale payment session flags so a
// retry starts clean, offers Retry (back into the payment screen) and
// Dashboard. Never marks anything as failed/succeeded on its own — this
// screen only reflects the query params the backend redirect already
// carried after its own hash verification.
export default function MobilePaymentFailure() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const reason = params.get('error');

  useEffect(() => {
    sessionStorage.removeItem('lastTxnId');
    sessionStorage.removeItem('paymentStatus');
    sessionStorage.removeItem('paymentCompleted');
  }, []);

  return (
    <div className="mobile-app" style={{ minHeight: '100vh', padding: 20 }}>
      <div style={{ textAlign: 'center', margin: '20px 0' }}>
        <div style={{ fontSize: 56 }} aria-hidden="true">❌</div>
        <p className="mobile-text-screen-title" style={{ color: 'var(--mobile-error)' }}>Payment Failed</p>
        <p className="mobile-text-caption">
          {reason === 'hash_mismatch' ? 'We could not verify this payment. No amount was confirmed as paid.' : 'Your payment could not be completed. No amount has been charged.'}
        </p>
      </div>

      <MobileCard>
        <p className="mobile-text-body">If any amount was deducted from your account, it will be refunded automatically within 5-7 business days. You can try the payment again.</p>
      </MobileCard>

      <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
        <MobileButton variant="secondary" onClick={() => navigate('/student/dashboard')}>Dashboard</MobileButton>
        <MobileButton onClick={() => navigate('/student/dashboard/payment')}>Try Again</MobileButton>
      </div>
    </div>
  );
}
