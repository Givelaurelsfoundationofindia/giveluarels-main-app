import React, { useCallback, useEffect, useState } from 'react';
import bdmApi from '../bdmApi';

// Read-only list of this BDM's own registrations. Unlike
// admin/pages/AdminRegistrations.jsx there is no edit/delete/mark-paid here
// on purpose — requirement #15 is explicit that a BDM must not be able to
// change payment status or student records; GET /api/bdm/registrations only
// ever returns rows where registered_by_bdm_id = this BDM's own id.
const BdmRegistrations = () => {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [filters, setFilters] = useState({ search: '', paymentMethod: '', paymentStatus: '' });
  const [detail, setDetail] = useState(null);

  const load = useCallback(async (p = page) => {
    const params = { page: p, pageSize };
    for (const [k, v] of Object.entries(filters)) if (v) params[k] = v;
    const res = await bdmApi.get('/bdm/registrations', { params });
    setRows(res.data.data.rows);
    setTotal(res.data.data.total);
  }, [filters, page]);

  useEffect(() => { load(page).catch(console.error); }, [load, page]);

  const applyFilters = () => { setPage(1); load(1).catch(console.error); };

  const openDetail = async (registrationId) => {
    const res = await bdmApi.get(`/bdm/registrations/${registrationId}`);
    setDetail(res.data.data);
  };

  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <>
      <div className="adm-header">
        <div>
          <h2>My Registrations</h2>
          <div className="sub">{total} total — registered by you</div>
        </div>
      </div>

      <div className="adm-controls">
        <input className="adm-input" style={{ minWidth: 240 }} placeholder="Search name / reg ID / mobile…"
          value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          onKeyDown={(e) => e.key === 'Enter' && applyFilters()} />
        <select className="adm-select" value={filters.paymentMethod} onChange={(e) => setFilters({ ...filters, paymentMethod: e.target.value })}>
          <option value="">All payment methods</option>
          <option value="ONLINE">Online</option>
          <option value="CASH">Cash</option>
          <option value="FREE">Free (Orphan Student)</option>
        </select>
        <select className="adm-select" value={filters.paymentStatus} onChange={(e) => setFilters({ ...filters, paymentStatus: e.target.value })}>
          <option value="">Any payment status</option>
          {['SUCCESS', 'PENDING', 'INITIATED', 'FAILED'].map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className="adm-btn" onClick={applyFilters}>Apply</button>
      </div>

      <div className="adm-panel adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th>Reg ID</th><th>Name</th><th>Class</th><th>Mobile</th>
              <th>Payment</th><th>Status</th><th>Hall ticket</th><th>Created</th><th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.registrationId}>
                <td><strong>{r.registrationId}</strong></td>
                <td>{r.fullName || '—'}</td>
                <td>{r.studentClass || '—'}</td>
                <td>{r.mobile || '—'}</td>
                <td>{r.paymentMethod === 'CASH' ? '💵 Cash' : r.paymentMethod === 'FREE' ? '🎓 Free' : '💳 Online'}</td>
                <td><span className={`adm-badge ${r.paymentStatus}`}>{r.paymentStatus}</span></td>
                <td>{r.hallTicketNumber || '—'}</td>
                <td>{r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '—'}</td>
                <td><button className="adm-btn ghost" onClick={() => openDetail(r.registrationId)}>View</button></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan="9" style={{ textAlign: 'center', color: '#94a3b8' }}>No registrations found</td></tr>}
          </tbody>
        </table>
        <div className="adm-pager">
          <button className="adm-btn ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>‹ Prev</button>
          <span>Page {page} of {pages}</span>
          <button className="adm-btn ghost" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next ›</button>
        </div>
      </div>

      {detail && (
        <div className="adm-modal-back" onClick={() => setDetail(null)}>
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <h3>{detail.registrationId} — {detail.fullName}</h3>
            <p style={{ fontSize: 13, color: '#64748b' }}>
              Class {detail.studentClass || '—'} · Mobile: {detail.mobile || '—'} ·
              Payment: <span className={`adm-badge ${detail.paymentStatus}`}>{detail.paymentStatus}</span> ({detail.paymentMethod === 'CASH' ? 'Cash' : detail.paymentMethod === 'FREE' ? 'Free — Orphan Student' : 'Online'})
              {detail.hallTicketNumber && <> · Hall ticket: <strong>{detail.hallTicketNumber}</strong></>}
            </p>
            <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 12, flexWrap: 'wrap' }}>
              {detail.photoUrl && (
                <img loading="lazy" src={detail.photoUrl} alt="student" style={{ height: 90, borderRadius: 10 }} />
              )}
              {detail.aadhaarUrl && (
                <a className="adm-btn ghost" href={detail.aadhaarUrl} target="_blank" rel="noreferrer">📄 View Aadhaar document</a>
              )}
              {detail.orphanCertificateUrl && (
                <a className="adm-btn ghost" href={detail.orphanCertificateUrl} target="_blank" rel="noreferrer">🎓 View Orphan Certificate</a>
              )}
            </div>
            <div className="adm-field-grid">
              <div className="adm-field"><label>School</label><input readOnly value={detail.schoolName || '—'} /></div>
              <div className="adm-field"><label>School type</label><input readOnly value={detail.schoolType || '—'} /></div>
              <div className="adm-field"><label>State</label><input readOnly value={detail.state || '—'} /></div>
              <div className="adm-field"><label>District</label><input readOnly value={detail.district || '—'} /></div>
              <div className="adm-field"><label>Registered on</label><input readOnly value={detail.createdAt ? new Date(detail.createdAt).toLocaleString('en-IN') : '—'} /></div>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
              <button className="adm-btn ghost" onClick={() => setDetail(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default BdmRegistrations;
