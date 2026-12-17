import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';

// Reached after a BDM-collected CASH registration or a completed Orphan
// Student (free) registration — see confirmCash() / the isOrphan branch of
// submitStudentDetails() in BdmRegisterStudent.jsx. The ONLINE path instead
// reuses the existing /payment-response -> /payment-success pages unchanged
// (see the BDM-aware tweak in frontend/src/pages/PaymentSuccess.jsx), per
// requirement #7 ("use the existing payment gateway and payment flow").
const PAYMENT_LABELS = { CASH: 'Cash', ONLINE: 'Online', FREE: 'Free (Orphan Student)' };

const BdmSuccess = () => {
  const { state } = useLocation();
  if (!state?.registration) return <Navigate to="/bdm/dashboard" replace />;

  const { registration, payment } = state;
  const paymentLabel = PAYMENT_LABELS[registration.paymentMethod] || 'Cash';

  return (
    <div className="adm-panel" style={{ maxWidth: 640, margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: 20 }}>
        <div style={{ fontSize: 56 }}>✅</div>
        <h2 style={{ color: '#15803d', margin: '8px 0 4px' }}>Registration Successful</h2>
        <p style={{ color: '#64748b', margin: 0 }}>The student has been registered and can log in with their Aadhaar number and date of birth.</p>
      </div>

      <div className="adm-field-grid">
        <div className="adm-field"><label>Student Name</label><input readOnly value={registration.fullName || '—'} /></div>
        <div className="adm-field"><label>Registration ID</label><input readOnly value={registration.registrationId} /></div>
        <div className="adm-field"><label>Class</label><input readOnly value={registration.studentClass || '—'} /></div>
        <div className="adm-field"><label>Payment</label><input readOnly value={paymentLabel} /></div>
        <div className="adm-field"><label>Payment Status</label><input readOnly value={registration.paymentStatus} /></div>
        <div className="adm-field"><label>Hall Ticket Number</label><input readOnly value={registration.hallTicketNumber || 'Generated'} /></div>
        <div className="adm-field"><label>Registered By</label><input readOnly value={localStorage.getItem('glf_bdm_name') || 'BDM'} /></div>
        <div className="adm-field"><label>Date</label>
          <input readOnly value={new Date(payment?.paymentDate || registration.createdAt || Date.now()).toLocaleString('en-IN')} /></div>
      </div>

      <div style={{ display: 'flex', gap: 12, marginTop: 24, justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link to="/bdm/register-student" className="adm-btn">➕ Register Another Student</Link>
        <Link to="/bdm/dashboard" className="adm-btn ghost">📊 Back to Dashboard</Link>
      </div>
    </div>
  );
};

export default BdmSuccess;
