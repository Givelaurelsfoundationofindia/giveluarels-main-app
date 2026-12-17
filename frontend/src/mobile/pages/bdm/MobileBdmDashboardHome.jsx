import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import bdmApi from '../../../bdm/bdmApi';
import { devError } from '../../../utils/logger';
import { MobileCard, MobileButton, MobileStatusBadge, MobileLoader, MobileErrorState } from '../../components';

// Same GET /bdm/dashboard and GET /bdm/registrations/pending calls as the
// desktop BdmDashboard.jsx - identical stats fields
// (totalRegistrations/pendingRegistrations/onlineRegistrations/
// cashRegistrations/freeRegistrations), nothing invented.
export default function MobileBdmDashboardHome() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashRes, pendingRes] = await Promise.all([
        bdmApi.get('/bdm/dashboard'),
        bdmApi.get('/bdm/registrations/pending').catch(() => ({ data: { data: [] } })),
      ]);
      setData(dashRes.data.data);
      setPending(pendingRes.data.data || []);
    } catch (err) {
      devError('BDM dashboard load error:', err);
      setError(err.response ? (err.response.status === 401 ? 'sessionExpired' : 'error') : 'offline');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <MobileLoader label="Loading dashboard…" />;
  if (error) return <MobileErrorState kind={error} onRetry={error === 'sessionExpired' ? () => navigate('/bdm/login') : load} />;

  const { bdm, stats, recentRegistrations } = data;

  return (
    <div>
      <p className="mobile-text-screen-title">Welcome, {bdm.fullName.split(' ')[0]}</p>
      <p className="mobile-text-caption" style={{ marginBottom: 20 }}>BDM ID: {bdm.bdmCode}</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 4 }}>
        <StatTile label="Total Registrations" value={stats.totalRegistrations} hint={`${stats.pendingRegistrations} pending`} />
        <StatTile label="Online Payments" value={stats.onlineRegistrations} hint="via Easebuzz" />
        <StatTile label="Cash Payments" value={stats.cashRegistrations} hint={bdm.cashPaymentEnabled ? 'Enabled' : 'Not enabled'} />
        <StatTile label="Free (Orphan)" value={stats.freeRegistrations || 0} hint="fee waived" />
      </div>

      {!bdm.cashPaymentEnabled && (
        <MobileCard>
          <p className="mobile-text-caption">Cash payment collection is not enabled for your account. You can still register students with Online Payment.</p>
        </MobileCard>
      )}

      <MobileButton onClick={() => navigate('/bdm/register-student')} style={{ margin: '16px 0' }}>+ Register New Student</MobileButton>

      {pending.length > 0 && (
        <MobileCard title={`Pending Registrations (${pending.length})`}>
          {pending.slice(0, 5).map((r) => (
            <div key={r.registrationId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--mobile-border)' }}>
              <div>
                <p className="mobile-text-body" style={{ fontWeight: 600 }}>{r.fullName || '(not saved yet)'}</p>
                <p className="mobile-text-caption">{r.registrationId}</p>
              </div>
              <MobileStatusBadge status="PENDING" label={r.stepCompletedDocuments ? 'Awaiting payment' : 'Incomplete'} />
            </div>
          ))}
        </MobileCard>
      )}

      <MobileCard title="Recent Registrations">
        {recentRegistrations.length === 0 ? (
          <p className="mobile-text-caption">No registrations yet — register your first student to get started.</p>
        ) : (
          recentRegistrations.map((r) => (
            <div key={r.registrationId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--mobile-border)' }}>
              <div>
                <p className="mobile-text-body" style={{ fontWeight: 600 }}>{r.fullName || '—'}</p>
                <p className="mobile-text-caption">{r.registrationId} · Class {r.studentClass || '—'}</p>
              </div>
              <MobileStatusBadge status={r.paymentStatus} />
            </div>
          ))
        )}
        <MobileButton variant="ghost" onClick={() => navigate('/bdm/registrations')} style={{ marginTop: 8 }}>View All</MobileButton>
      </MobileCard>
    </div>
  );
}

function StatTile({ label, value, hint }) {
  return (
    <div className="mobile-card" style={{ margin: 0, textAlign: 'center' }}>
      <p className="mobile-text-caption">{label}</p>
      <p className="mobile-text-screen-title" style={{ margin: '4px 0' }}>{value}</p>
      <p className="mobile-text-caption">{hint}</p>
    </div>
  );
}
