import React, { useCallback, useEffect, useState } from 'react';
import adminApi from '../adminApi';

const AdminPayments = () => {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [failureLogs, setFailureLogs] = useState([]);
  const [showFailures, setShowFailures] = useState(false);

  useEffect(() => {
    adminApi.get('/admin/failure-logs')
      .then((res) => setFailureLogs(res.data.data || []))
      .catch(console.error);
  }, []);

  const load = useCallback(async (p = 1) => {
    const params = { page: p, pageSize };
    if (status) params.status = status;
    if (search) params.search = search;
    const res = await adminApi.get('/admin/payments', { params });
    setRows(res.data.data.rows);
    setTotal(res.data.data.total);
  }, [status, search]);

  useEffect(() => { load(page).catch(console.error); }, [load, page]);

  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <>
      <div className="adm-header">
        <div><h2>Payments</h2><div className="sub">{total} transactions</div></div>
        <button className="adm-btn green" onClick={async () => {
          const res = await adminApi.get('/admin/payments/export.csv', { responseType: 'blob' });
          const url = URL.createObjectURL(res.data);
          const a = document.createElement('a');
          a.href = url;
          a.download = `gtst-payments-${new Date().toISOString().slice(0, 10)}.csv`;
          a.click();
          URL.revokeObjectURL(url);
        }}><i className="fas fa-file-csv"></i> Export CSV</button>
      </div>

      <div className="adm-controls">
        <input className="adm-input" style={{ minWidth: 240 }} placeholder="Search txn / reg ID / name / mobile…"
          value={search} onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (setPage(1), load(1))} />
        <select className="adm-select" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {['SUCCESS', 'FAILED', 'CREATED'].map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className="adm-btn" onClick={() => { setPage(1); load(1); }}>Apply</button>
      </div>

      <div className="adm-panel adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr><th>Txn ID</th><th>Reg ID</th><th>Student</th><th>Amount</th><th>Status</th><th>Gateway</th><th>Easepay ID</th><th>Mobile</th><th>Date</th></tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.txnid}>
                <td>{p.txnid}</td>
                <td><strong>{p.registrationId}</strong></td>
                <td>{p.studentName || '—'}</td>
                <td>₹{p.amount}</td>
                <td><span className={`adm-badge ${p.status}`}>{p.status}</span></td>
                <td>{p.gateway}</td>
                <td>{p.easepayId || '—'}</td>
                <td>{p.mobile || '—'}</td>
                <td>{new Date(p.paymentDate || p.createdAt).toLocaleString('en-IN')}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan="9" style={{ textAlign: 'center', color: '#94a3b8' }}>No payments found</td></tr>}
          </tbody>
        </table>
        <div className="adm-pager">
          <button className="adm-btn ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>‹ Prev</button>
          <span>Page {page} of {pages}</span>
          <button className="adm-btn ghost" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next ›</button>
        </div>
      </div>

      <div className="adm-panel">
        <h3 style={{ cursor: 'pointer' }} onClick={() => setShowFailures(!showFailures)}>
          ⚠️ Payment failure reports ({failureLogs.length}) {showFailures ? '▾' : '▸'}
        </h3>
        {showFailures && (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>Txn ID</th><th>Error</th><th>Occurred</th></tr></thead>
              <tbody>
                {failureLogs.map((f) => (
                  <tr key={f.id}>
                    <td>{f.txnid || '—'}</td>
                    <td style={{ whiteSpace: 'normal' }}>{f.error}</td>
                    <td>{new Date(f.occurred_at || f.created_at).toLocaleString('en-IN')}</td>
                  </tr>
                ))}
                {failureLogs.length === 0 && <tr><td colSpan="3" style={{ color: '#94a3b8' }}>No failures reported</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
};

export default AdminPayments;
