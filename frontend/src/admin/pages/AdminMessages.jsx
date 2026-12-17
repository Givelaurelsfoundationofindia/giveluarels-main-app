import React, { useEffect, useState } from 'react';
import adminApi from '../adminApi';

const AdminMessages = () => {
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState('');
  const [open, setOpen] = useState(null);

  const load = () =>
    adminApi.get('/admin/messages', { params: filter ? { status: filter } : {} })
      .then((res) => setRows(res.data.data.rows));

  useEffect(() => { load().catch(console.error); }, [filter]); // eslint-disable-line react-hooks/exhaustive-deps

  const setStatus = async (id, status) => {
    await adminApi.patch(`/admin/messages/${id}`, { status });
    setOpen(null);
    await load();
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this message permanently?')) return;
    await adminApi.delete(`/admin/messages/${id}`);
    setOpen(null);
    await load();
  };

  const openMessage = async (m) => {
    setOpen(m);
    if (m.status === 'new') await setStatusSilent(m.id, 'read');
  };

  const setStatusSilent = async (id, status) => {
    await adminApi.patch(`/admin/messages/${id}`, { status });
    await load();
  };

  return (
    <>
      <div className="adm-header">
        <div><h2>Messages</h2><div className="sub">Contact form submissions</div></div>
        <select className="adm-select" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All</option>
          <option value="new">New</option>
          <option value="read">Read</option>
          <option value="resolved">Resolved</option>
        </select>
      </div>

      <div className="adm-panel adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Status</th><th>From</th><th>Email</th><th>Subject</th><th>Source</th><th>Received</th><th></th></tr></thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id} style={{ fontWeight: m.status === 'new' ? 600 : 400 }}>
                <td><span className={`adm-badge ${m.status}`}>{m.status}</span></td>
                <td>{m.name}</td>
                <td>{m.email}</td>
                <td>{m.subject || '—'}</td>
                <td>{m.source}</td>
                <td>{new Date(m.created_at).toLocaleString('en-IN')}</td>
                <td><button className="adm-btn ghost" onClick={() => openMessage(m)}>Open</button></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan="7" style={{ textAlign: 'center', color: '#94a3b8' }}>No messages</td></tr>}
          </tbody>
        </table>
      </div>

      {open && (
        <div className="adm-modal-back" onClick={() => setOpen(null)}>
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <h3>{open.subject || 'No subject'}</h3>
            <p style={{ fontSize: 13, color: '#64748b' }}>
              From <strong>{open.name}</strong> &lt;{open.email}&gt; · {new Date(open.created_at).toLocaleString('en-IN')} · via {open.source}
            </p>
            <div style={{ background: '#f8fafc', borderRadius: 10, padding: 16, whiteSpace: 'pre-wrap', fontSize: 14 }}>{open.message}</div>
            <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
              <a className="adm-btn" href={`mailto:${open.email}?subject=Re: ${encodeURIComponent(open.subject || 'Your enquiry')}`}>Reply by email</a>
              <button className="adm-btn green" onClick={() => setStatus(open.id, 'resolved')}>Mark resolved</button>
              <button className="adm-btn danger" onClick={() => remove(open.id)}>Delete</button>
              <button className="adm-btn ghost" onClick={() => setOpen(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AdminMessages;
