import React, { useCallback, useEffect, useState } from 'react';
import bdmApi from '../../../bdm/bdmApi';
import { devError } from '../../../utils/logger';
import {
  MobileInput, MobileSelect, MobileButton, MobileStatusBadge, MobileLoader,
  MobileEmptyState, MobileErrorState, MobileModal,
} from '../../components';

// Same GET /bdm/registrations (paginated, filtered, scoped server-side to
// this BDM's own rows only) and GET /bdm/registrations/:id (detail) calls
// as the desktop BdmRegistrations.jsx. Cards instead of a data table -
// the desktop's 9-column table would need horizontal scrolling at phone
// widths, which the brief explicitly calls out to avoid.
export default function MobileBdmRegistrations() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [search, setSearch] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [detail, setDetail] = useState(null);

  const load = useCallback(async (p = 1) => {
    setLoading(true);
    setError(null);
    try {
      const params = { page: p, pageSize };
      if (search) params.search = search;
      if (paymentStatus) params.paymentStatus = paymentStatus;
      const res = await bdmApi.get('/bdm/registrations', { params });
      setRows(res.data.data.rows);
      setTotal(res.data.data.total);
      setPage(p);
    } catch (err) {
      devError('BDM registrations load error:', err);
      setError(err.response ? 'error' : 'offline');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, paymentStatus]);

  useEffect(() => { load(1); }, [load]);

  const openDetail = async (registrationId) => {
    try {
      const res = await bdmApi.get(`/bdm/registrations/${registrationId}`);
      setDetail(res.data.data);
    } catch (err) {
      devError('BDM registration detail error:', err);
    }
  };

  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <MobileInput placeholder="Search name / reg ID / mobile…" value={search} onChange={(e) => setSearch(e.target.value)} />
      <MobileSelect
        placeholder="Any payment status"
        options={['SUCCESS', 'PENDING', 'INITIATED', 'FAILED']}
        value={paymentStatus}
        onChange={(e) => setPaymentStatus(e.target.value)}
      />

      <p className="mobile-text-caption" style={{ marginBottom: 12 }}>{total} total — registered by you</p>

      {loading ? (
        <MobileLoader />
      ) : error ? (
        <MobileErrorState kind={error} onRetry={() => load(page)} />
      ) : rows.length === 0 ? (
        <MobileEmptyState icon="🔍" title="No registrations found" />
      ) : (
        rows.map((r) => (
          <button key={r.registrationId} type="button" className="mobile-card" style={{ width: '100%', border: 'none', textAlign: 'left', cursor: 'pointer' }} onClick={() => openDetail(r.registrationId)}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <p className="mobile-text-body" style={{ fontWeight: 700 }}>{r.fullName || '—'}</p>
                <p className="mobile-text-caption">{r.registrationId} · Class {r.studentClass || '—'}</p>
                <p className="mobile-text-caption">{r.paymentMethod === 'CASH' ? '💵 Cash' : r.paymentMethod === 'FREE' ? '🎓 Free' : '💳 Online'}</p>
              </div>
              <MobileStatusBadge status={r.paymentStatus} />
            </div>
          </button>
        ))
      )}

      {!loading && !error && pages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
          <MobileButton variant="secondary" disabled={page <= 1} onClick={() => load(page - 1)} style={{ width: 'auto' }}>‹ Prev</MobileButton>
          <span className="mobile-text-caption">Page {page} of {pages}</span>
          <MobileButton variant="secondary" disabled={page >= pages} onClick={() => load(page + 1)} style={{ width: 'auto' }}>Next ›</MobileButton>
        </div>
      )}

      <MobileModal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.registrationId}>
        {detail && (
          <>
            <p className="mobile-text-body" style={{ fontWeight: 700, fontSize: 18 }}>{detail.fullName}</p>
            <p className="mobile-text-caption" style={{ marginBottom: 12 }}>Class {detail.studentClass || '—'} · {detail.mobile || '—'}</p>
            <MobileStatusBadge status={detail.paymentStatus} />
            {detail.hallTicketNumber && <p className="mobile-text-caption" style={{ marginTop: 8 }}>Hall Ticket: <strong>{detail.hallTicketNumber}</strong></p>}
            <DetailRow label="School" value={detail.schoolName} />
            <DetailRow label="School Type" value={detail.schoolType} />
            <DetailRow label="State" value={detail.state} />
            <DetailRow label="District" value={detail.district} />
            <DetailRow label="Registered" value={detail.createdAt ? new Date(detail.createdAt).toLocaleString('en-IN') : '—'} />
            {detail.photoUrl && <img src={detail.photoUrl} alt="Student" style={{ height: 90, borderRadius: 10, marginTop: 12 }} />}
            <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
              {detail.aadhaarUrl && <a href={detail.aadhaarUrl} target="_blank" rel="noreferrer" className="mobile-btn mobile-btn--secondary" style={{ width: 'auto', textDecoration: 'none' }}>📄 Aadhaar</a>}
              {detail.orphanCertificateUrl && <a href={detail.orphanCertificateUrl} target="_blank" rel="noreferrer" className="mobile-btn mobile-btn--secondary" style={{ width: 'auto', textDecoration: 'none' }}>🎓 Orphan Cert.</a>}
            </div>
          </>
        )}
      </MobileModal>
    </div>
  );
}

function DetailRow({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--mobile-border)' }}>
      <span className="mobile-text-caption">{label}</span>
      <span className="mobile-text-body" style={{ fontWeight: 600 }}>{value || '—'}</span>
    </div>
  );
}
