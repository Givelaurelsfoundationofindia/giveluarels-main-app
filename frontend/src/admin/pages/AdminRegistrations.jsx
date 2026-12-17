import React, { useCallback, useEffect, useState } from 'react';
import adminApi from '../adminApi';

const STATES = ['Andhra Pradesh', 'Telangana', 'Kerala', 'Tamil Nadu', 'Karnataka'];
const SCHOOL_TYPES = ['Government School', 'Private School', 'Orphan Student'];
// There's no separate "registration status" / "application status" column in
// the schema - both requested filters map onto the same step-completion
// flags, so this one dropdown covers both.
const REGISTRATION_STATUSES = [
  ['BASIC_PENDING', 'Basic Info Pending'],
  ['DOCUMENTS_PENDING', 'Documents Pending'],
  ['PAYMENT_PENDING', 'Payment Pending'],
  ['COMPLETED', 'Registration Completed'],
];
const EDIT_FIELDS = [
  ['fullName', 'Full name'], ['gender', 'Gender'], ['parentName', 'Parent name'],
  ['mobile', 'Mobile'], ['email', 'Email'], ['studentClass', 'Class'],
  ['schoolType', 'School type'], ['schoolName', 'School name'], ['schoolAddress', 'School address'],
  ['cityVillage', 'City/Village'], ['state', 'State'], ['district', 'District'], ['pincode', 'Pincode'],
];

const DEFAULT_FILTERS = {
  search: '', state: '', classLevel: '', paymentStatus: '',
  // BDM Portal filters — additive, existing filters above are untouched.
  registeredByRole: '', bdmId: '', paymentMethod: '', dateFrom: '', dateTo: '',
  // Extended filter set — registrationId/studentName/schoolName are
  // dedicated AND-combinable fields, distinct from the fuzzy `search` box
  // above (which OR-matches several columns for one term).
  registrationId: '', studentName: '', schoolName: '', schoolType: '',
  district: '', referralCode: '', registrationStatus: '', paymentDateFrom: '', paymentDateTo: '',
};

const AdminRegistrations = () => {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [filters, setFilters] = useState({ ...DEFAULT_FILTERS });
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [detail, setDetail] = useState(null); // { registration, payments }
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const [bdms, setBdms] = useState([]);

  const load = useCallback(async (p = page, f = filters) => {
    const params = { page: p, pageSize };
    for (const [k, v] of Object.entries(f)) if (v) params[k] = v;
    const res = await adminApi.get('/admin/registrations', { params });
    setRows(res.data.data.rows);
    setTotal(res.data.data.total);
  }, [filters, page]);

  useEffect(() => { load(page).catch(console.error); }, [load, page]);
  useEffect(() => { adminApi.get('/admin/bdms').then((res) => setBdms(res.data.data.rows)).catch(() => {}); }, []);

  const applyFilters = () => { setPage(1); load(1).catch(console.error); };
  const resetFilters = () => {
    setFilters({ ...DEFAULT_FILTERS });
    setPage(1);
    load(1, { ...DEFAULT_FILTERS }).catch(console.error);
  };

  const openDetail = async (registrationId) => {
    const res = await adminApi.get(`/admin/registrations/${registrationId}`);
    setDetail(res.data.data);
    setEdit({ ...res.data.data.registration });
  };

  const saveEdit = async () => {
    setBusy(true);
    try {
      const patch = {};
      for (const [k] of EDIT_FIELDS) patch[k] = edit[k];
      await adminApi.patch(`/admin/registrations/${detail.registration.registrationId}`, patch);
      setDetail(null);
      await load();
      alert('✅ Registration updated');
    } catch (err) {
      alert(err.response?.data?.message || 'Update failed');
    } finally { setBusy(false); }
  };

  const markPaid = async () => {
    if (!window.confirm('Force-mark this registration as PAID? A hall ticket number will be generated.')) return;
    setBusy(true);
    try {
      await adminApi.patch(`/admin/registrations/${detail.registration.registrationId}`, { paymentStatus: 'SUCCESS' });
      setDetail(null);
      await load();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed');
    } finally { setBusy(false); }
  };

  const remove = async (registrationId) => {
    if (!window.confirm(`Delete registration ${registrationId}? This cannot be undone.`)) return;
    await adminApi.delete(`/admin/registrations/${registrationId}`);
    setDetail(null);
    await load();
  };

  const exportCsv = async () => {
    const res = await adminApi.get('/admin/registrations/export.csv', { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gtst-registrations-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <>
      <div className="adm-header">
        <div>
          <h2>Registrations</h2>
          <div className="sub">{total} total</div>
        </div>
        <button className="adm-btn green" onClick={exportCsv}><i className="fas fa-file-csv"></i> Export CSV</button>
      </div>

      <div className="adm-controls">
        <input className="adm-input" style={{ minWidth: 240 }} placeholder="Search name / reg ID / mobile / Aadhaar…"
          value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          onKeyDown={(e) => e.key === 'Enter' && applyFilters()} />
        <select className="adm-select" value={filters.state} onChange={(e) => setFilters({ ...filters, state: e.target.value })}>
          <option value="">All states</option>
          {STATES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="adm-select" value={filters.classLevel} onChange={(e) => setFilters({ ...filters, classLevel: e.target.value })}>
          <option value="">All classes</option>
          {['6', '7', '8', '9'].map((c) => <option key={c} value={c}>Class {c}</option>)}
        </select>
        <select className="adm-select" value={filters.paymentStatus} onChange={(e) => setFilters({ ...filters, paymentStatus: e.target.value })}>
          <option value="">Any payment status</option>
          {['SUCCESS', 'PENDING', 'INITIATED', 'FAILED'].map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="adm-select" value={filters.registeredByRole} onChange={(e) => setFilters({ ...filters, registeredByRole: e.target.value, bdmId: '' })}>
          <option value="">All students &amp; BDM registrations</option>
          <option value="STUDENT">Normal student registrations</option>
          <option value="BDM">BDM registrations</option>
        </select>
        {filters.registeredByRole === 'BDM' && (
          <select className="adm-select" value={filters.bdmId} onChange={(e) => setFilters({ ...filters, bdmId: e.target.value })}>
            <option value="">All BDMs</option>
            {bdms.map((b) => <option key={b.id} value={b.id}>{b.fullName} ({b.bdmCode})</option>)}
          </select>
        )}
        <select className="adm-select" value={filters.paymentMethod} onChange={(e) => setFilters({ ...filters, paymentMethod: e.target.value })}>
          <option value="">Cash, online &amp; free</option>
          <option value="ONLINE">Online payments</option>
          <option value="CASH">Cash payments</option>
          <option value="FREE">Free (Orphan Student)</option>
        </select>
        <input className="adm-input" type="date" title="Registration date from" value={filters.dateFrom} onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })} />
        <input className="adm-input" type="date" title="Registration date to" value={filters.dateTo} onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })} />
        <button className="adm-btn" onClick={applyFilters}>Apply Filters</button>
        <button className="adm-btn ghost" onClick={resetFilters}>Reset Filters</button>
        <button className="adm-btn ghost" onClick={() => setShowMoreFilters((v) => !v)}>
          {showMoreFilters ? '▲ Fewer Filters' : '▼ More Filters'}
        </button>
      </div>

      {showMoreFilters && (
        <div className="adm-panel">
          <div className="adm-field-grid">
            <div className="adm-field">
              <label>Registration ID</label>
              <input value={filters.registrationId} placeholder="e.g. GTST26100001"
                onChange={(e) => setFilters({ ...filters, registrationId: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && applyFilters()} />
            </div>
            <div className="adm-field">
              <label>Student Name</label>
              <input value={filters.studentName} placeholder="Student name"
                onChange={(e) => setFilters({ ...filters, studentName: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && applyFilters()} />
            </div>
            <div className="adm-field">
              <label>School Name</label>
              <input value={filters.schoolName} placeholder="School name"
                onChange={(e) => setFilters({ ...filters, schoolName: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && applyFilters()} />
            </div>
            <div className="adm-field">
              <label>School Type</label>
              <select value={filters.schoolType} onChange={(e) => setFilters({ ...filters, schoolType: e.target.value })}>
                <option value="">All school types</option>
                {SCHOOL_TYPES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="adm-field">
              <label>District</label>
              <input value={filters.district} placeholder="District"
                onChange={(e) => setFilters({ ...filters, district: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && applyFilters()} />
            </div>
            <div className="adm-field">
              <label>Referral Code</label>
              <input value={filters.referralCode} placeholder="Referral code"
                onChange={(e) => setFilters({ ...filters, referralCode: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && applyFilters()} />
            </div>
            <div className="adm-field">
              <label>Registration / Application Status</label>
              <select value={filters.registrationStatus} onChange={(e) => setFilters({ ...filters, registrationStatus: e.target.value })}>
                <option value="">Any status</option>
                {REGISTRATION_STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <div className="adm-field">
              <label>Payment Date From</label>
              <input type="date" value={filters.paymentDateFrom} onChange={(e) => setFilters({ ...filters, paymentDateFrom: e.target.value })} />
            </div>
            <div className="adm-field">
              <label>Payment Date To</label>
              <input type="date" value={filters.paymentDateTo} onChange={(e) => setFilters({ ...filters, paymentDateTo: e.target.value })} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
            <button className="adm-btn" onClick={applyFilters}>Apply Filters</button>
            <button className="adm-btn ghost" onClick={resetFilters}>Reset Filters</button>
          </div>
        </div>
      )}

      <div className="adm-panel adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th>Reg ID</th><th>Name</th><th>Class</th><th>Mobile</th><th>State</th>
              <th>School type</th><th>Registered By</th><th>Payment</th><th>Method</th><th>Hall ticket</th><th>Created</th><th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.registrationId}>
                <td><strong>{r.registrationId}</strong></td>
                <td>{r.fullName || '—'}</td>
                <td>{r.studentClass || '—'}</td>
                <td>{r.mobile || '—'}</td>
                <td>{r.state || '—'}</td>
                <td>{r.schoolType || '—'}</td>
                <td>{r.registeredByRole === 'BDM' ? <span className="adm-badge PENDING">BDM</span> : <span className="adm-badge read">Self</span>}</td>
                <td><span className={`adm-badge ${r.paymentStatus}`}>{r.paymentStatus}</span></td>
                <td>{r.paymentMethod === 'CASH' ? '💵 Cash' : r.paymentMethod === 'FREE' ? '🎓 Free' : '💳 Online'}</td>
                <td>{r.hallTicketNumber || '—'}</td>
                <td>{r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '—'}</td>
                <td><button className="adm-btn ghost" onClick={() => openDetail(r.registrationId)}>View</button></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan="12" style={{ textAlign: 'center', color: '#94a3b8' }}>No registrations found</td></tr>}
          </tbody>
        </table>
        <div className="adm-pager">
          <button className="adm-btn ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>‹ Prev</button>
          <span>Page {page} of {pages}</span>
          <button className="adm-btn ghost" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next ›</button>
        </div>
      </div>

      {detail && edit && (
        <div className="adm-modal-back" onClick={() => setDetail(null)}>
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <h3>{detail.registration.registrationId} — {detail.registration.fullName}</h3>
            <p style={{ fontSize: 13, color: '#64748b' }}>
              Aadhaar: {detail.registration.aadhaarNumber} · DOB: {detail.registration.dob || '—'} ·
              Payment: <span className={`adm-badge ${detail.registration.paymentStatus}`}>{detail.registration.paymentStatus}</span>
              {' '}({detail.registration.paymentMethod === 'CASH' ? 'Cash' : detail.registration.paymentMethod === 'FREE' ? 'Free — Orphan Student' : 'Online'})
              {detail.registration.hallTicketNumber && <> · Hall ticket: <strong>{detail.registration.hallTicketNumber}</strong></>}
              <br />
              Registered by: <strong>{detail.registration.registeredByRole === 'BDM' ? 'BDM' : 'Self-registration'}</strong>
              {detail.registration.registeredByRole === 'BDM' && detail.registration.registeredByBdmId && (
                <> ({bdms.find((b) => b.id === detail.registration.registeredByBdmId)?.fullName || detail.registration.registeredByBdmId})</>
              )}
            </p>
            <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 12, flexWrap: 'wrap' }}>
              {detail.registration.photoUrl && (
                <img loading="lazy" src={detail.registration.photoUrl} alt="student" style={{ height: 110, borderRadius: 10 }} />
              )}
              {detail.registration.aadhaarUrl && (
                <a className="adm-btn ghost" href={detail.registration.aadhaarUrl} target="_blank" rel="noreferrer">
                  📄 View Aadhaar document
                </a>
              )}
              {detail.registration.orphanCertificateUrl && (
                <a className="adm-btn ghost" href={detail.registration.orphanCertificateUrl} target="_blank" rel="noreferrer">
                  🎓 View Orphan Certificate
                </a>
              )}
            </div>
            <div className="adm-field-grid">
              {EDIT_FIELDS.map(([key, label]) => (
                <div className="adm-field" key={key}>
                  <label>{label}</label>
                  {key === 'gender' ? (
                    <select value={edit[key] || ''} onChange={(e) => setEdit({ ...edit, [key]: e.target.value })}>
                      <option value="">—</option><option>Male</option><option>Female</option>
                    </select>
                  ) : key === 'studentClass' ? (
                    <select value={edit[key] || ''} onChange={(e) => setEdit({ ...edit, [key]: e.target.value })}>
                      <option value="">—</option>{['6', '7', '8', '9'].map((c) => <option key={c}>{c}</option>)}
                    </select>
                  ) : key === 'schoolType' ? (
                    <select value={edit[key] || ''} onChange={(e) => setEdit({ ...edit, [key]: e.target.value })}>
                      <option value="">—</option><option>Government School</option><option>Private School</option><option>Orphan Student</option>
                    </select>
                  ) : key === 'state' ? (
                    <select value={edit[key] || ''} onChange={(e) => setEdit({ ...edit, [key]: e.target.value })}>
                      <option value="">—</option>{STATES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  ) : (
                    <input value={edit[key] || ''} onChange={(e) => setEdit({ ...edit, [key]: e.target.value })} />
                  )}
                </div>
              ))}
            </div>

            <h3 style={{ marginTop: 20 }}>Payments</h3>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead><tr><th>Txn ID</th><th>Amount</th><th>Status</th><th>Gateway</th><th>Date</th></tr></thead>
                <tbody>
                  {detail.payments.map((p) => (
                    <tr key={p.txnid}>
                      <td>{p.txnid}</td><td>₹{Number(p.amount)}</td>
                      <td><span className={`adm-badge ${p.status}`}>{p.status}</span></td>
                      <td>{p.gateway}</td>
                      <td>{p.payment_date ? new Date(p.payment_date).toLocaleString('en-IN') : '—'}</td>
                    </tr>
                  ))}
                  {detail.payments.length === 0 && <tr><td colSpan="5" style={{ color: '#94a3b8' }}>No payment attempts</td></tr>}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 20, flexWrap: 'wrap' }}>
              <button className="adm-btn" onClick={saveEdit} disabled={busy}>💾 Save changes</button>
              {detail.registration.paymentStatus !== 'SUCCESS' && (
                <button className="adm-btn green" onClick={markPaid} disabled={busy}>Mark as paid</button>
              )}
              <button className="adm-btn danger" onClick={() => remove(detail.registration.registrationId)} disabled={busy}>Delete</button>
              <button className="adm-btn ghost" onClick={() => setDetail(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AdminRegistrations;
