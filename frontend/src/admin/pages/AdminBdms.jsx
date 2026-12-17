import React, { useEffect, useState } from 'react';
import adminApi from '../adminApi';

// BDM Management — admin-only (requireAdmin gates every /api/admin/* route
// server-side; a BDM has no route to this page and no token that would
// pass requireAdmin even if they guessed the URL).
const AdminBdms = () => {
  const [rows, setRows] = useState([]);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newBdm, setNewBdm] = useState({ email: '', password: '', fullName: '', phone: '' });
  const [resetFor, setResetFor] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  const load = () => adminApi.get('/admin/bdms').then((res) => setRows(res.data.data.rows)).catch((err) => setError(err.response?.data?.message || 'Could not load BDMs'));
  useEffect(() => { load(); }, []);

  const createBdm = async (e) => {
    e.preventDefault();
    try {
      await adminApi.post('/admin/bdms', newBdm);
      setNewBdm({ email: '', password: '', fullName: '', phone: '' });
      setShowCreate(false);
      await load();
      alert('✅ BDM account created');
    } catch (err) {
      alert(err.response?.data?.message || 'Could not create BDM');
    }
  };

  const toggleCash = async (bdm) => {
    setBusyId(bdm.id);
    try {
      await adminApi.patch(`/admin/bdms/${bdm.id}/cash-permission`, { enabled: !bdm.cashPaymentEnabled });
      await load();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update cash permission');
    } finally { setBusyId(''); }
  };

  const toggleActive = async (bdm) => {
    setBusyId(bdm.id);
    try {
      await adminApi.patch(`/admin/bdms/${bdm.id}`, { isActive: !bdm.isActive });
      await load();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update status');
    } finally { setBusyId(''); }
  };

  const resetPassword = async (e) => {
    e.preventDefault();
    try {
      await adminApi.post(`/admin/bdms/${resetFor.id}/reset-password`, { newPassword });
      setResetFor(null);
      setNewPassword('');
      alert(`✅ Password reset for ${resetFor.fullName}`);
    } catch (err) {
      alert(err.response?.data?.message || 'Could not reset password');
    }
  };

  const removeBdm = async (bdm) => {
    if (!window.confirm(`Remove BDM ${bdm.fullName} (${bdm.bdmCode})? Their existing registrations stay in the system.`)) return;
    try {
      await adminApi.delete(`/admin/bdms/${bdm.id}`);
      await load();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not remove BDM');
    }
  };

  return (
    <>
      <div className="adm-header">
        <div><h2>BDM Management</h2><div className="sub">Business Development Managers &amp; their cash payment permission</div></div>
        <button className="adm-btn" onClick={() => setShowCreate(true)}>➕ Add BDM</button>
      </div>

      {error && <div className="adm-panel" style={{ color: '#b91c1c' }}>{error}</div>}

      <div className="adm-panel adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th>BDM Name</th><th>BDM ID</th><th>Email</th><th>Status</th>
              <th>Cash Permission</th><th>Total</th><th>Online</th><th>Cash</th><th>Free</th><th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id}>
                <td>{b.fullName}</td>
                <td><strong>{b.bdmCode}</strong></td>
                <td>{b.email}</td>
                <td><span className={`adm-badge ${b.isActive ? 'resolved' : 'FAILED'}`}>{b.isActive ? 'Active' : 'Disabled'}</span></td>
                <td><span className={`adm-badge ${b.cashPaymentEnabled ? 'resolved' : 'PENDING'}`}>{b.cashPaymentEnabled ? 'ENABLED' : 'DISABLED'}</span></td>
                <td>{b.registrations.total}</td>
                <td>{b.registrations.online}</td>
                <td>{b.registrations.cash}</td>
                <td>{b.registrations.free}</td>
                <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button className="adm-btn ghost" disabled={busyId === b.id} onClick={() => toggleCash(b)}>
                    {b.cashPaymentEnabled ? 'Disable Cash' : 'Enable Cash'}
                  </button>
                  <button className="adm-btn ghost" disabled={busyId === b.id} onClick={() => toggleActive(b)}>
                    {b.isActive ? 'Disable' : 'Enable'}
                  </button>
                  <button className="adm-btn ghost" onClick={() => setResetFor(b)}>Reset password</button>
                  <button className="adm-btn danger" onClick={() => removeBdm(b)}>Remove</button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan="10" style={{ textAlign: 'center', color: '#94a3b8' }}>No BDM accounts yet</td></tr>}
          </tbody>
        </table>
      </div>

      {showCreate && (
        <div className="adm-modal-back" onClick={() => setShowCreate(false)}>
          <div className="adm-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <h3>Add BDM</h3>
            <form onSubmit={createBdm} className="adm-field-grid">
              <div className="adm-field"><label>Full name</label>
                <input required value={newBdm.fullName} onChange={(e) => setNewBdm({ ...newBdm, fullName: e.target.value })} /></div>
              <div className="adm-field"><label>Email</label>
                <input type="email" required value={newBdm.email} onChange={(e) => setNewBdm({ ...newBdm, email: e.target.value })} /></div>
              <div className="adm-field"><label>Phone</label>
                <input value={newBdm.phone} onChange={(e) => setNewBdm({ ...newBdm, phone: e.target.value })} /></div>
              <div className="adm-field"><label>Password (min 8 chars)</label>
                <input type="password" required minLength={8} value={newBdm.password} onChange={(e) => setNewBdm({ ...newBdm, password: e.target.value })} /></div>
              <div style={{ display: 'flex', gap: 10, gridColumn: '1 / -1' }}>
                <button className="adm-btn" type="submit">Create BDM</button>
                <button className="adm-btn ghost" type="button" onClick={() => setShowCreate(false)}>Cancel</button>
              </div>
            </form>
            <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 10 }}>
              A BDM ID (e.g. BDM001) is generated automatically. Cash payment permission starts DISABLED — enable it from the table above once you're ready.
            </p>
          </div>
        </div>
      )}

      {resetFor && (
        <div className="adm-modal-back" onClick={() => setResetFor(null)}>
          <div className="adm-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
            <h3>Reset password — {resetFor.fullName}</h3>
            <form onSubmit={resetPassword} className="adm-field-grid">
              <div className="adm-field"><label>New password (min 8 chars)</label>
                <input type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></div>
              <div style={{ display: 'flex', gap: 10, gridColumn: '1 / -1' }}>
                <button className="adm-btn" type="submit">Reset password</button>
                <button className="adm-btn ghost" type="button" onClick={() => setResetFor(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default AdminBdms;
