import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../../../services/axiosConfig';
import { devError } from '../../../utils/logger';
import { clearStudentNativeSession } from '../../../utils/nativeSession';
import { formatDob } from '../../../utils/dateUtils';
import { MobileCard, MobileButton, MobileLoader, MobileErrorState, MobileConfirmationDialog } from '../../components';

// Same GET /registration/:id?mobile= call as the dashboard home and
// application screens (mapRegistration() field names, nothing invented).
// Only shows fields that already exist on the record - no new "contact
// information" or profile fields beyond what registration already
// collects, per the brief's "do not expose unnecessary sensitive data"
// instruction: Aadhaar number and raw document URLs are deliberately
// NOT shown here (they're already visible during the application
// review step where the student entered them).
export default function MobileProfile() {
  const navigate = useNavigate();
  const [registration, setRegistration] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const registrationId = sessionStorage.getItem('registrationId');
    const mobile = sessionStorage.getItem('studentMobile');
    try {
      if (registrationId && mobile) {
        const res = await axiosInstance.get(`/registration/${registrationId}`, { params: { mobile } });
        setRegistration(res.data.data || null);
      }
    } catch (err) {
      devError('Profile load error:', err);
      setError(err.response ? 'error' : 'offline');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleLogout = () => {
    sessionStorage.clear();
    clearStudentNativeSession();
    navigate('/login');
  };

  if (loading) return <MobileLoader label="Loading profile…" />;
  if (error) return <MobileErrorState kind={error} onRetry={load} />;

  const name = registration?.fullName || sessionStorage.getItem('studentName') || 'Student';

  return (
    <div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '12px 0 20px' }}>
        {registration?.photoUrl ? (
          <img src={registration.photoUrl} alt={name} style={{ width: 88, height: 88, borderRadius: '50%', objectFit: 'cover', marginBottom: 10, border: '3px solid var(--mobile-bg-white)', boxShadow: 'var(--mobile-shadow-sm)' }} />
        ) : (
          <div style={{ width: 88, height: 88, borderRadius: '50%', background: 'var(--mobile-header-grad)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, fontWeight: 700, marginBottom: 10 }}>
            {name.charAt(0).toUpperCase()}
          </div>
        )}
        <p className="mobile-text-screen-title">{name}</p>
        {registration?.registrationId && <p className="mobile-text-caption">Reg. ID: {registration.registrationId}</p>}
      </div>

      {registration ? (
        <>
          <MobileCard title="Registration Details">
            <ProfileRow label="Class" value={registration.studentClass} />
            <ProfileRow label="School" value={registration.schoolName} />
            <ProfileRow label="Date of Birth" value={formatDob(registration.dateOfBirth || registration.dob)} />
            <ProfileRow label="Gender" value={registration.gender} />
          </MobileCard>
          <MobileCard title="Contact Information">
            <ProfileRow label="Mobile" value={registration.mobile} />
            <ProfileRow label="Email" value={registration.email} />
          </MobileCard>
        </>
      ) : (
        <MobileCard>
          <p className="mobile-text-caption">Complete your application to see your registration details here.</p>
        </MobileCard>
      )}

      <MobileButton variant="danger" onClick={() => setConfirmLogout(true)} style={{ marginTop: 12 }}>Logout</MobileButton>

      <MobileConfirmationDialog
        open={confirmLogout}
        title="Logout?"
        message="Are you sure you want to logout?"
        confirmLabel="Logout"
        danger
        onConfirm={handleLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </div>
  );
}

function ProfileRow({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--mobile-border)' }}>
      <span className="mobile-text-caption">{label}</span>
      <span className="mobile-text-body" style={{ fontWeight: 600 }}>{value || '—'}</span>
    </div>
  );
}
