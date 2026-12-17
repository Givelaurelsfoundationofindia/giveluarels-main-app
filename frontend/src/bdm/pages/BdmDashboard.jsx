import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import bdmApi from '../bdmApi';

// Mirrors the structure of admin/pages/AdminOverview.jsx (same adm-stat-grid
// / adm-panel / adm-table classes) but scoped to GET /api/bdm/dashboard,
// which the backend already restricts to this BDM's own rows only.
const BdmDashboard = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(null);

  useEffect(() => {
    bdmApi.get('/bdm/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load dashboard'));
    bdmApi.get('/bdm/registrations/pending')
      .then((res) => setPending(res.data.data))
      .catch(() => setPending([]));
  }, []);

  if (error) return <div className="adm-panel" style={{ color: '#b91c1c' }}>{error}</div>;
  if (!data) return <div className="adm-panel">Loading dashboard…</div>;

  const { bdm, stats, recentRegistrations } = data;

  return (
    <>
      <div className="adm-header">
        <div>
          <h2>Welcome, {bdm.fullName}</h2>
          <div className="sub">BDM ID: {bdm.bdmCode} · {bdm.email}</div>
        </div>
        <Link to="/bdm/register-student" className="adm-btn"><i className="fas fa-user-plus"></i> Register New Student</Link>
      </div>

      <div className="adm-stat-grid">
        <div className="adm-stat"><div className="lbl">Total Registrations</div><div className="val">{stats.totalRegistrations}</div><div className="hint">{stats.pendingRegistrations} payment pending</div></div>
        <div className="adm-stat green"><div className="lbl">Online Payments</div><div className="val">{stats.onlineRegistrations}</div><div className="hint">via Easebuzz</div></div>
        <div className="adm-stat orange"><div className="lbl">Cash Payments</div><div className="val">{stats.cashRegistrations}</div><div className="hint">
          {bdm.cashPaymentEnabled ? 'Cash permission enabled' : 'Cash permission not enabled'}
        </div></div>
        <div className="adm-stat"><div className="lbl">Free (Orphan Student)</div><div className="val">{stats.freeRegistrations || 0}</div><div className="hint">exam fee waived</div></div>
      </div>

      {!bdm.cashPaymentEnabled && (
        <div className="adm-panel" style={{ background: '#fef3c7', border: '1px solid #fcd34d' }}>
          <p style={{ margin: 0, color: '#92400e', fontSize: 13.5 }}>
            ℹ️ Cash payment collection is not enabled for your account. You can still register students with Online Payment.
            Contact the administrator if you need cash collection enabled.
          </p>
        </div>
      )}

      {pending && pending.length > 0 && (
        <div className="adm-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ margin: 0 }}>Pending Registrations</h3>
            <span className="adm-badge PENDING">{pending.length} not yet paid</span>
          </div>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr><th>Student Name</th><th>Registration ID</th><th>Last Updated</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {pending.map((r) => (
                  <tr key={r.registrationId}>
                    <td>{r.fullName || '(details not saved yet)'}</td>
                    <td><strong>{r.registrationId}</strong></td>
                    <td>{r.updatedAt ? new Date(r.updatedAt).toLocaleString('en-IN') : '—'}</td>
                    <td>
                      {r.stepCompletedDocuments
                        ? <span className="adm-badge PENDING">Awaiting payment</span>
                        : <span className="adm-badge PENDING">Details incomplete</span>}
                    </td>
                    <td>
                      <Link to={`/bdm/register-student?continue=${r.registrationId}`} className="adm-btn ghost">
                        Continue →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="adm-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ margin: 0 }}>Recent Registrations</h3>
          <Link to="/bdm/registrations" className="adm-btn ghost">View all</Link>
        </div>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr><th>Student Name</th><th>Registration ID</th><th>Class</th><th>Payment</th><th>Status</th><th>Date</th></tr>
            </thead>
            <tbody>
              {recentRegistrations.map((r) => (
                <tr key={r.registrationId}>
                  <td>{r.fullName || '—'}</td>
                  <td><strong>{r.registrationId}</strong></td>
                  <td>{r.studentClass || '—'}</td>
                  <td>{r.paymentMethod === 'CASH' ? '💵 Cash' : r.paymentMethod === 'FREE' ? '🎓 Free' : '💳 Online'}</td>
                  <td><span className={`adm-badge ${r.paymentStatus}`}>{r.paymentStatus}</span></td>
                  <td>{r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '—'}</td>
                </tr>
              ))}
              {recentRegistrations.length === 0 && (
                <tr><td colSpan="6" style={{ textAlign: 'center', color: '#94a3b8' }}>No registrations yet — register your first student to get started.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export default BdmDashboard;
