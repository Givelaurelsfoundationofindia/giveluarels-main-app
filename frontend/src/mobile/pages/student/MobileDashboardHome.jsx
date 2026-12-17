import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../../../services/axiosConfig';
import { devError } from '../../../utils/logger';
import { MobileCard, MobileButton, MobileStatusBadge, MobileLoader, MobileErrorState, MobileModal } from '../../components';
import { getStudentExamSlot } from '../../../config/examSchedule';

// Same data sources as the desktop StudentDashboard.jsx: GET
// /registration/:id?mobile= and GET /payment/registration/:id (both
// already tolerate "not found yet" as a normal 200/null state - see
// backend/src/routes/registration.routes.js and payment.routes.js).
// No new backend field is read here that isn't already returned by
// mapRegistration() (backend/src/utils/normalize.js).
function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export default function MobileDashboardHome() {
  const navigate = useNavigate();
  const [registration, setRegistration] = useState(null);
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showTimetable, setShowTimetable] = useState(false);

  const studentName = sessionStorage.getItem('studentName') || 'Student';

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const registrationId = sessionStorage.getItem('registrationId');
    const mobile = sessionStorage.getItem('studentMobile');
    try {
      if (registrationId && mobile) {
        const regRes = await axiosInstance.get(`/registration/${registrationId}`, { params: { mobile } });
        setRegistration(regRes.data.data || null);

        const payRes = await axiosInstance.get(`/payment/registration/${registrationId}`);
        setPayment(payRes.data.data || null);
      }
    } catch (err) {
      devError('Dashboard load error:', err);
      if (!err.response) setError('offline');
      else if (err.response.status === 401) setError('sessionExpired');
      else setError('error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <MobileLoader label="Loading your dashboard…" />;
  if (error) {
    return <MobileErrorState kind={error} onRetry={error === 'sessionExpired' ? () => navigate('/login') : load} />;
  }

  const isPaid = registration?.paymentStatus === 'SUCCESS';
  const basicDone = Boolean(registration?.stepCompletedBasic);
  const docsDone = Boolean(registration?.stepCompletedDocuments);

  let statusLabel = 'Application Not Started';
  let statusHint = 'Complete your registration to book your exam slot.';
  if (basicDone && !docsDone) { statusLabel = 'Documents Pending'; statusHint = 'Upload your photo and Aadhaar to continue.'; }
  else if (basicDone && docsDone && !isPaid) { statusLabel = 'Payment Pending'; statusHint = 'Complete payment to confirm your registration.'; }
  else if (isPaid) { statusLabel = 'Registration Complete'; statusHint = 'Your hall ticket and study materials are ready.'; }

  return (
    <div>
      <p className="mobile-text-screen-title">{greeting()}, {studentName.split(' ')[0]} 👋</p>
      <p className="mobile-text-caption" style={{ marginBottom: 20 }}>Welcome to your GTST+ dashboard</p>

      <MobileCard title="Registration Status">
        <p className="mobile-text-body" style={{ fontWeight: 600, marginBottom: 4 }}>{statusLabel}</p>
        <p className="mobile-text-caption" style={{ marginBottom: 12 }}>{statusHint}</p>
        {registration?.paymentStatus && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className="mobile-text-caption">Payment:</span>
            <MobileStatusBadge status={registration.paymentStatus} />
          </div>
        )}
        {!isPaid && (
          <MobileButton onClick={() => navigate('/student/dashboard/application')} style={{ marginTop: 12 }}>
            {basicDone ? 'Continue Application' : 'Start Application'}
          </MobileButton>
        )}
      </MobileCard>

      {registration?.schoolName && (
        <MobileCard title="Your Details">
          <p className="mobile-text-body">Class: {registration.studentClass || '—'}</p>
          <p className="mobile-text-body">School: {registration.schoolName}</p>
          {registration.registrationId && <p className="mobile-text-caption" style={{ marginTop: 4 }}>Registration ID: {registration.registrationId}</p>}
        </MobileCard>
      )}

      {/* GTST+ Final Exam Timetable Card */}
      {(() => {
        const studentSlot = getStudentExamSlot(registration?.studentClass || sessionStorage.getItem('studentClass'));
        return (
          <MobileCard title="GTST+ Final Exam Timetable">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#1e40af' }}>📅 Sunday, 20 Dec 2026</span>
              <span style={{ fontSize: 11, background: '#dbeafe', color: '#1e40af', padding: '2px 8px', borderRadius: 999, fontWeight: 700 }}>
                Online &bull; 60 Min
              </span>
            </div>

            {studentSlot.match ? (
              <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 8, padding: '10px 12px', marginBottom: 10 }}>
                <div style={{ fontSize: 11, color: '#047857', fontWeight: 800, textTransform: 'uppercase' }}>
                  🎯 Your Allotted Slot ({studentSlot.class})
                </div>
                <div style={{ fontSize: 15, fontWeight: 800, color: '#064e3b', marginTop: 2 }}>
                  {studentSlot.time}
                </div>
                <div style={{ fontSize: 11, color: '#047857', marginTop: 3 }}>
                  Session: {studentSlot.session} &bull; Check-in: <strong>{studentSlot.checkin}</strong>
                </div>
              </div>
            ) : (
              <div style={{ fontSize: 12, color: '#334155', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px 12px', marginBottom: 10 }}>
                <div style={{ fontWeight: 700, color: '#1e40af', marginBottom: 3 }}>☀️ Morning Session</div>
                <div style={{ marginLeft: 8, color: '#475569' }}>6th Class: 10:00 AM – 11:00 AM</div>
                <div style={{ marginLeft: 8, color: '#475569', marginBottom: 6 }}>7th Class: 12:00 PM – 01:00 PM</div>
                <div style={{ fontWeight: 700, color: '#7e22ce', marginBottom: 3 }}>🌤️ Afternoon Session</div>
                <div style={{ marginLeft: 8, color: '#475569' }}>8th Class: 02:00 PM – 03:00 PM</div>
                <div style={{ marginLeft: 8, color: '#475569' }}>9th Class: 04:00 PM – 05:00 PM</div>
              </div>
            )}

            <MobileButton
              onClick={() => setShowTimetable(true)}
              style={{ width: '100%', marginTop: 2 }}
            >
              📋 View Timetable Poster
            </MobileButton>
          </MobileCard>
        );
      })()}

      {/* Timetable Poster Modal */}
      <MobileModal
        open={showTimetable}
        onClose={() => setShowTimetable(false)}
        title="Final Exam Timetable"
      >
        <div style={{ textAlign: 'center' }}>
          <img
            src="/mock2_exam_timetable.jpg"
            alt="GTST+ Final Exam Timetable"
            style={{ width: '100%', height: 'auto', borderRadius: 8, display: 'block', marginBottom: 12 }}
          />
          <div style={{ fontSize: 12, color: '#475569', textAlign: 'left', lineHeight: 1.5, marginBottom: 14 }}>
            <div>&bull; <strong>Exam Date:</strong> Sunday, 20 December 2026</div>
            <div>&bull; <strong>Morning:</strong> 6th (10–11 AM), 7th (12–1 PM)</div>
            <div>&bull; <strong>Afternoon:</strong> 8th (2–3 PM), 9th (4–5 PM)</div>
            <div>&bull; <strong>Duration:</strong> 1 Hour (60 questions / 60 minutes)</div>
            <div>&bull; <strong>Reporting:</strong> Login 10 minutes early</div>
          </div>
          <MobileButton onClick={() => setShowTimetable(false)} style={{ width: '100%' }}>
            Close
          </MobileButton>
        </div>
      </MobileModal>

      <p className="mobile-text-section-title" style={{ margin: '20px 0 12px' }}>Quick Actions</p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <QuickAction label="Hall Ticket" icon="🎫" locked={!isPaid} onClick={() => navigate('/student/dashboard/hallticket')} />
        <QuickAction label="Study Materials" icon="📚" locked={!isPaid} onClick={() => navigate('/student/dashboard/materials')} />
        <QuickAction label="Profile" icon="👤" onClick={() => navigate('/student/dashboard/profile')} />
        <QuickAction label="Application" icon="📝" onClick={() => navigate('/student/dashboard/application')} />
      </div>
    </div>
  );
}

function QuickAction({ label, icon, locked, onClick }) {
  return (
    <button
      type="button"
      className="mobile-card"
      style={{ border: 'none', textAlign: 'center', opacity: locked ? 0.5 : 1, cursor: 'pointer' }}
      onClick={locked ? undefined : onClick}
      disabled={locked}
    >
      <div style={{ fontSize: 26, marginBottom: 6 }} aria-hidden="true">{icon}</div>
      <p className="mobile-text-caption" style={{ fontWeight: 600, color: 'var(--mobile-text)' }}>{label}</p>
      {locked && <p className="mobile-text-caption" style={{ marginTop: 2 }}>Locked</p>}
    </button>
  );
}
