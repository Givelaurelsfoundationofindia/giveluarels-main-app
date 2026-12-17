import React, { useEffect, useState } from 'react';
import adminApi from '../adminApi';

const BarList = ({ title, data }) => {
  const entries = Object.entries(data || {}).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...entries.map(([, v]) => v));
  return (
    <div className="adm-panel">
      <h3>{title}</h3>
      {entries.length === 0 && <p style={{ color: '#94a3b8', fontSize: 13 }}>No data yet</p>}
      {entries.map(([name, count]) => (
        <div className="adm-bar-row" key={name}>
          <span className="name">{name}</span>
          <div className="adm-bar-track"><div className="adm-bar-fill" style={{ width: `${(count / max) * 100}%` }} /></div>
          <span className="cnt">{count}</span>
        </div>
      ))}
    </div>
  );
};

const AdminOverview = () => {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi.get('/admin/stats')
      .then((res) => setStats(res.data.data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load stats'));
  }, []);

  if (error) return <div className="adm-panel" style={{ color: '#b91c1c' }}>{error}</div>;
  if (!stats) return <div className="adm-panel">Loading dashboard…</div>;

  const maxDay = Math.max(1, ...stats.last7Days.map((d) => d.registrations));

  return (
    <>
      <div className="adm-header">
        <div>
          <h2>Overview</h2>
          <div className="sub">GTST+ Scholarship Exam — live figures</div>
        </div>
      </div>

      <div className="adm-stat-grid">
        <div className="adm-stat"><div className="lbl">Total Registrations</div><div className="val">{stats.totalRegistrations}</div><div className="hint">{stats.pendingRegistrations} incomplete</div></div>
        <div className="adm-stat green"><div className="lbl">Paid Registrations</div><div className="val">{stats.paidRegistrations}</div><div className="hint">{stats.successfulPayments} successful payments</div></div>
        <div className="adm-stat orange"><div className="lbl">Revenue</div><div className="val">₹{Number(stats.totalRevenue).toLocaleString('en-IN')}</div><div className="hint">all successful payments</div></div>
        <div className="adm-stat red"><div className="lbl">Failed Payments</div><div className="val">{stats.failedPayments}</div><div className="hint">{stats.newMessages} new messages</div></div>
      </div>

      <div className="adm-panel">
        <h3>Last 7 days — registrations</h3>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 130, padding: '6px 4px' }}>
          {stats.last7Days.map((d) => (
            <div key={d.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#0f172a' }}>{d.registrations}</span>
              <div style={{ width: '100%', maxWidth: 46, height: `${Math.max(4, (d.registrations / maxDay) * 90)}px`, background: 'linear-gradient(180deg,#3949ab,#1a237e)', borderRadius: 6 }} />
              <span style={{ fontSize: 11, color: '#94a3b8' }}>{d.date.slice(5)}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
        <BarList title="Registrations by state" data={stats.byState} />
        <BarList title="Registrations by class" data={stats.byClass} />
        <BarList title="School type" data={stats.bySchoolType} />
      </div>
    </>
  );
};

export default AdminOverview;
