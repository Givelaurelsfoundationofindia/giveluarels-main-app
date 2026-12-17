import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosInstance, { getFrontendUrl } from '../../../services/axiosConfig';
import { devError, devLog } from '../../../utils/logger';
import { getFeeAmount, formatCurrency } from '../../../utils/paymentUtils';
import { MobileCard, MobileButton, MobileLoader, MobileErrorState } from '../../components';

// Same POST /payment/create-order payload as Register.js, and the exact
// same hidden-form-POST technique (initiateEasebuzzPayment in
// Register.js:1038-1084) to submit to Easebuzz - preserved unchanged
// since the brief is explicit that payment verification/integration
// must not be modified. The WebView navigates away to Easebuzz and back
// exactly as a mobile browser tab already does today; no deep-link
// plumbing was introduced (see the Phase 4 report's known issues).
export default function MobilePayment() {
  const navigate = useNavigate();
  const [registration, setRegistration] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const registrationId = sessionStorage.getItem('registrationId');
    const mobile = sessionStorage.getItem('studentMobile');
    try {
      if (!registrationId || !mobile) { setError('error'); return; }
      const res = await axiosInstance.get(`/registration/${registrationId}`, { params: { mobile } });
      setRegistration(res.data.data || null);
    } catch (err) {
      devError('Payment screen load error:', err);
      setError(err.response ? 'error' : 'offline');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const submitToEasebuzz = (orderData) => {
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = orderData.easebuzzUrl;
    const returnUrl = orderData.returnUrl || `${getFrontendUrl()}/payment-response`;
    const params = {
      key: orderData.key, txnid: orderData.txnid,
      amount: parseFloat(orderData.amount).toFixed(2),
      productinfo: orderData.productInfo, firstname: orderData.firstName,
      email: orderData.email, phone: orderData.phone,
      surl: returnUrl, furl: returnUrl,
      udf1: orderData.udf1 || '', udf2: orderData.udf2 || '', udf3: orderData.udf3 || '',
      udf4: orderData.udf4 || '', udf5: orderData.udf5 || '', hash: orderData.hash,
    };
    devLog('Submitting mobile payment form:', params);
    Object.entries(params).forEach(([key, value]) => {
      const input = document.createElement('input');
      input.type = 'hidden'; input.name = key; input.value = value;
      form.appendChild(input);
    });
    document.body.appendChild(form);
    form.submit();
  };

  const handlePay = async () => {
    setPayError('');
    setPaying(true);
    try {
      const res = await axiosInstance.post('/payment/create-order', {
        registrationId: registration.registrationId,
        amount: getFeeAmount(registration.schoolType),
        email: registration.email,
        mobile: registration.mobile,
        studentName: registration.fullName,
        ownerMobile: sessionStorage.getItem('studentMobile') || registration.mobile,
      });
      if (res.data.success) {
        submitToEasebuzz(res.data.data);
      } else {
        setPayError(res.data.message || 'Could not start payment. Please try again.');
        setPaying(false);
      }
    } catch (err) {
      setPayError(err.response?.data?.message || 'Could not start payment. Please try again.');
      setPaying(false);
    }
  };

  if (loading) return <MobileLoader label="Loading payment details…" />;
  if (error) return <MobileErrorState kind={error} onRetry={load} />;
  if (!registration) return <MobileErrorState title="No application found" message="Please complete your application first." onRetry={() => navigate('/student/dashboard/application')} retryLabel="Go to Application" />;

  if (registration.paymentStatus === 'SUCCESS') {
    return (
      <MobileCard title="Payment Already Completed">
        <p className="mobile-text-success">Your payment has already been completed successfully.</p>
        <MobileButton onClick={() => navigate('/student/dashboard')} style={{ marginTop: 12 }}>Back to Dashboard</MobileButton>
      </MobileCard>
    );
  }

  const fee = getFeeAmount(registration.schoolType);
  // See Register.js's isInAppBrowser for why: an in-app WebView (Instagram,
  // Facebook, etc.) often blocks the Easebuzz redirect, leaving the student
  // stuck with a generic gateway error instead of a real transaction.
  const isInAppBrowser = typeof navigator !== 'undefined'
    && /FBAN|FBAV|Instagram|Line\/|WeChat|MicroMessenger|Snapchat|Twitter|TikTok/i.test(navigator.userAgent || '');

  return (
    <div>
      <MobileCard title="Examination Fee">
        <p className="mobile-text-body">School Type: {registration.schoolType}</p>
        <p className="mobile-text-body" style={{ fontWeight: 700, fontSize: 28, marginTop: 8 }}>{formatCurrency(fee)}</p>
      </MobileCard>

      <MobileCard title="Payment Summary">
        <Row label="Student" value={registration.fullName} />
        <Row label="Registration ID" value={registration.registrationId} />
        <Row label="Class" value={registration.studentClass} />
      </MobileCard>

      {isInAppBrowser && (
        <p className="mobile-text-caption" role="alert" style={{ background: '#fff7ed', border: '1px solid #fdba74', borderRadius: 8, padding: 10, margin: '12px 0', color: '#9a3412' }}>
          ⚠️ You're viewing this inside an app's built-in browser, which often blocks the payment gateway. Tap the menu and choose "Open in Chrome" before paying.
        </p>
      )}

      {payError && <p className="mobile-text-error" style={{ margin: '12px 0' }}>{payError}</p>}

      <MobileButton onClick={handlePay} loading={paying} style={{ marginTop: 8 }}>
        Pay {formatCurrency(fee)} Now
      </MobileButton>
      <p className="mobile-text-caption" style={{ textAlign: 'center', marginTop: 10 }}>
        You will be redirected to the secure Easebuzz payment gateway.
      </p>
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
