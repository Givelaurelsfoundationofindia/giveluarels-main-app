import React from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { MobileCard, MobileButton } from '../../components';

// Reached after a BDM-collected CASH or completed Orphan Student (free)
// registration - same router-state handoff as the desktop BdmSuccess.jsx
// (state.registration / state.payment). The ONLINE path instead reuses
// the existing /payment-response -> /payment-success pages unchanged.
const PAYMENT_LABELS = { CASH: 'Cash', ONLINE: 'Online', FREE: 'Free (Orphan Student)' };

export default function MobileBdmSuccess() {
  const { state } = useLocation();
  const navigate = useNavigate();
  if (!state?.registration) return <Navigate to="/bdm/dashboard" replace />;

  const { registration, payment } = state;
  const paymentLabel = PAYMENT_LABELS[registration.paymentMethod] || 'Cash';

  return (
    <div>
      <div style={{ textAlign: 'center', margin: '12px 0 20px' }}>
        <div style={{ fontSize: 56 }} aria-hidden="true">✅</div>
        <p className="mobile-text-screen-title" style={{ color: 'var(--mobile-success)' }}>Registration Successful</p>
        <p className="mobile-text-caption">The student can log in with their Aadhaar number and date of birth.</p>
      </div>

      <MobileCard>
        <Row label="Student Name" value={registration.fullName} />
        <Row label="Registration ID" value={registration.registrationId} />
        <Row label="Class" value={registration.studentClass} />
        <Row label="Payment" value={paymentLabel} />
        <Row label="Payment Status" value={registration.paymentStatus} />
        <Row label="Hall Ticket Number" value={registration.hallTicketNumber || 'Generated'} />
        <Row label="Registered By" value={localStorage.getItem('glf_bdm_name') || 'BDM'} />
        <Row label="Date" value={new Date(payment?.paymentDate || registration.createdAt || Date.now()).toLocaleString('en-IN')} />
      </MobileCard>

      <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
        <MobileButton variant="secondary" onClick={() => navigate('/bdm/dashboard')}>Dashboard</MobileButton>
        <MobileButton onClick={() => navigate('/bdm/register-student')}>Register Another</MobileButton>
      </div>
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
