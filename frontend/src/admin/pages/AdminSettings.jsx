import React, { useEffect, useState } from 'react';
import adminApi from '../adminApi';

const AdminSettings = () => {
  const [settings, setSettings] = useState(null);
  const [busy, setBusy] = useState(false);
  const [admins, setAdmins] = useState([]);
  const [newAdmin, setNewAdmin] = useState({ email: '', password: '', fullName: '' });

  const loadAdmins = () => adminApi.get('/admin/admins').then((res) => setAdmins(res.data.data)).catch(console.error);
  useEffect(() => { loadAdmins(); }, []);

  const addAdmin = async (e) => {
    e.preventDefault();
    try {
      await adminApi.post('/admin/admins', newAdmin);
      setNewAdmin({ email: '', password: '', fullName: '' });
      await loadAdmins();
      alert('✅ Admin account created');
    } catch (err) {
      alert(err.response?.data?.message || 'Could not create admin');
    }
  };

  const removeAdmin = async (id, email) => {
    if (!window.confirm(`Remove admin access for ${email}?`)) return;
    try {
      await adminApi.delete(`/admin/admins/${id}`);
      await loadAdmins();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not remove admin');
    }
  };

  useEffect(() => {
    adminApi.get('/admin/settings').then((res) => {
      const s = res.data.data || {};
      setSettings({
        exam: s.exam || { date: '2026-12-20', mockExam1Date: '2026-10-11', mockExam2Date: '2026-11-15', time: '10:00 AM - 11:00 AM', durationMinutes: 60, totalQuestions: 120, maxMarks: 120 },
        registration: s.registration || { opensOn: '2026-07-15', closesOn: '2026-12-10', open: true },
        fees: s.fees || { government: 99, private: 299 },
      });
    }).catch(console.error);
  }, []);

  const save = async () => {
    setBusy(true);
    try {
      await adminApi.put('/admin/settings', settings);
      alert('✅ Settings saved');
    } catch (err) {
      alert(err.response?.data?.message || 'Save failed');
    } finally { setBusy(false); }
  };

  if (!settings) return <div className="adm-panel">Loading…</div>;

  const upd = (section, key, value) =>
    setSettings({ ...settings, [section]: { ...settings[section], [key]: value } });

  return (
    <>
      <div className="adm-header">
        <div><h2>Settings</h2><div className="sub">Exam & registration configuration</div></div>
        <button className="adm-btn" onClick={save} disabled={busy}>{busy ? 'Saving…' : '💾 Save all'}</button>
      </div>

      <div className="adm-panel">
        <h3>Final Exam</h3>
        <div className="adm-field-grid">
          <div className="adm-field"><label>Final Exam date</label>
            <input type="date" value={settings.exam.date} onChange={(e) => upd('exam', 'date', e.target.value)} /></div>
          <div className="adm-field"><label>Mock Exam 1 date</label>
            <input type="date" value={settings.exam.mockExam1Date || ''} onChange={(e) => upd('exam', 'mockExam1Date', e.target.value)} /></div>
          <div className="adm-field"><label>Time</label>
            <input value={settings.exam.time} onChange={(e) => upd('exam', 'time', e.target.value)} /></div>
          <div className="adm-field"><label>Duration (minutes)</label>
            <input type="number" value={settings.exam.durationMinutes} onChange={(e) => upd('exam', 'durationMinutes', Number(e.target.value))} /></div>
          <div className="adm-field"><label>Total questions</label>
            <input type="number" value={settings.exam.totalQuestions} onChange={(e) => upd('exam', 'totalQuestions', Number(e.target.value))} /></div>
        </div>
      </div>

      <div className="adm-panel">
        <h3>Registration window</h3>
        <div className="adm-field-grid">
          <div className="adm-field"><label>Opens on</label>
            <input type="date" value={settings.registration.opensOn} onChange={(e) => upd('registration', 'opensOn', e.target.value)} /></div>
          <div className="adm-field"><label>Closes on</label>
            <input type="date" value={settings.registration.closesOn} onChange={(e) => upd('registration', 'closesOn', e.target.value)} /></div>
          <div className="adm-field"><label>Registrations open</label>
            <select value={String(settings.registration.open)} onChange={(e) => upd('registration', 'open', e.target.value === 'true')}>
              <option value="true">Open</option><option value="false">Closed</option>
            </select></div>
        </div>
      </div>

      <div className="adm-panel">
        <h3>Fees (₹)</h3>
        <div className="adm-field-grid">
          <div className="adm-field"><label>Government school</label>
            <input type="number" value={settings.fees.government} onChange={(e) => upd('fees', 'government', Number(e.target.value))} /></div>
          <div className="adm-field"><label>Private school</label>
            <input type="number" value={settings.fees.private} onChange={(e) => upd('fees', 'private', Number(e.target.value))} /></div>
        </div>
        <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 10 }}>
          Note: fee changes take effect for new orders; the backend re-derives the amount server-side.
        </p>
      </div>

      <div className="adm-panel">
        <h3>Admin accounts</h3>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Name</th><th>Email</th><th>Added</th><th></th></tr></thead>
            <tbody>
              {admins.map((a) => (
                <tr key={a.id}>
                  <td>{a.full_name || '—'}</td>
                  <td>{a.email}</td>
                  <td>{new Date(a.created_at).toLocaleDateString('en-IN')}</td>
                  <td><button className="adm-btn danger" onClick={() => removeAdmin(a.id, a.email)}>Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ fontSize: 12, color: '#94a3b8', margin: '10px 0' }}>
          Supabase Auth users with the admin role (e.g. via the Supabase dashboard) can also log in;
          they are managed in Supabase, not listed here.
        </p>
        <form onSubmit={addAdmin} className="adm-field-grid" style={{ alignItems: 'end' }}>
          <div className="adm-field"><label>Full name</label>
            <input value={newAdmin.fullName} onChange={(e) => setNewAdmin({ ...newAdmin, fullName: e.target.value })} /></div>
          <div className="adm-field"><label>Email</label>
            <input type="email" required value={newAdmin.email} onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })} /></div>
          <div className="adm-field"><label>Password (min 8 chars)</label>
            <input type="password" required minLength={8} value={newAdmin.password} onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })} /></div>
          <div><button className="adm-btn" type="submit">➕ Add admin</button></div>
        </form>
      </div>
    </>
  );
};

export default AdminSettings;
