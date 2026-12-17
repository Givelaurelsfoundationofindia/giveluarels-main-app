import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axiosInstance from '../../../services/axiosConfig';
import { devLog, devError } from '../../../utils/logger';
import { MobileLoader } from '../../components';
import '../../styles/mobile.css';

// Mobile equivalent of PaymentResponseHandler.js, wired at the SAME
// top-level /payment-response path the backend's Easebuzz-return handler
// redirects to (backend/src/routes/payment.routes.js) - this can't be
// nested under /student/dashboard since the backend redirect target is
// fixed. Same reconciliation call (POST /payment/update-status, backend-
// verified, never trusting the redirect status alone) and same
// /payment-success / /payment-failure handoff.
export default function MobilePaymentResponseHandler() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const run = async () => {
      const txnid = searchParams.get('txnid');
      const status = searchParams.get('status');
      const easepayId = searchParams.get('easepayid') || searchParams.get('easepay_id');
      const registrationId = searchParams.get('udf1') || searchParams.get('registrationId');
      const amount = searchParams.get('amount');
      const registeredByRole = searchParams.get('registeredByRole') || 'STUDENT';

      if (!txnid) {
        navigate('/payment-failure?error=missing_txnid', { replace: true });
        return;
      }

      const isSuccess = ['success', 'SUCCESS', '1', 'true'].includes(status);
      const qs = new URLSearchParams();
      qs.set('txnid', txnid);
      if (registrationId) qs.set('registrationId', registrationId);
      if (easepayId) qs.set('easepayid', easepayId);
      if (amount) qs.set('amount', amount);
      qs.set('registeredByRole', registeredByRole);

      if (!isSuccess) {
        devLog('Mobile payment response: not successful', status);
        navigate(`/payment-failure?${qs.toString()}`, { replace: true });
        return;
      }

      try {
        const regId = registrationId || sessionStorage.getItem('registrationId') || txnid;
        await axiosInstance.post('/payment/update-status', {
          registrationId: regId, txnid, paymentStatus: 'SUCCESS', easepayId: easepayId || '',
        });
        sessionStorage.setItem('paymentCompleted', 'true');
        sessionStorage.setItem('paymentStatus', 'SUCCESS');
        sessionStorage.setItem('txnid', txnid);
        if (regId) sessionStorage.setItem('registrationId', regId);
        qs.set('status', 'SUCCESS');
        navigate(`/payment-success?${qs.toString()}`, { replace: true });
      } catch (err) {
        devError('Mobile payment update-status failed:', err);
        // Same as desktop: still route to the success page even if this
        // reconciliation call failed (network blip) - PaymentSuccess
        // re-verifies independently against /payment/details/:txnid,
        // which is the actual source of truth either way.
        qs.set('status', 'SUCCESS');
        navigate(`/payment-success?${qs.toString()}`, { replace: true });
      }
    };
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  return (
    <div className="mobile-app" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <MobileLoader label="Confirming your payment…" />
        <p className="mobile-text-caption">Please don't close the app</p>
      </div>
    </div>
  );
}
