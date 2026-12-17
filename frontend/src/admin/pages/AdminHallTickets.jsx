import React, { useCallback, useEffect, useState } from 'react';
import adminApi from '../adminApi';
import QRCodeImage from '../../components/QRCodeImage';

const formatDateTime = (value, empty = '—') => {
  if (!value) return empty;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unavailable' : date.toLocaleString('en-IN');
};

// Mirrors the backend check (http/https, max 2048 chars) so the preview and
// Save button only react to links the server will accept.
const isValidQrUrl = (value) => {
  try {
    const url = new URL(value.trim());
    return ['http:', 'https:'].includes(url.protocol) && url.href.length <= 2048;
  } catch {
    return false;
  }
};

const AdminHallTickets = () => {
  const [release, setRelease] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [qrUrl, setQrUrl] = useState('');
  const [examUrl, setExamUrl] = useState('');

  const loadRelease = useCallback(async () => {
    setError('');
    try {
      const response = await adminApi.get('/admin/hall-tickets/release');
      setRelease(response.data.data);
      setQrUrl(response.data.data.qrUrl || '');
      setExamUrl(response.data.data.examUrl || '');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load Hall Ticket release status.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadRelease(); }, [loadRelease]);

  const draftUrl = qrUrl.trim();
  const draftValid = isValidQrUrl(draftUrl);
  const savedUrl = release?.qrUrl || '';
  const hasUnsavedLink = draftUrl !== savedUrl;

  const draftExamUrl = examUrl.trim();
  const draftExamValid = !draftExamUrl || isValidQrUrl(draftExamUrl);
  const savedExamUrl = release?.examUrl || '';
  const hasUnsavedExamLink = draftExamUrl !== savedExamUrl;

  const runAction = async (key, request, successMessage) => {
    setBusy(key);
    setError('');
    setNotice('');
    try {
      const response = await request();
      setRelease(response.data.data);
      setQrUrl(response.data.data.qrUrl || '');
      setExamUrl(response.data.data.examUrl || '');
      setNotice(response.data.message || successMessage);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update Hall Ticket settings.');
    } finally {
      setBusy('');
    }
  };

  const saveQrLink = () => runAction(
    'save',
    () => adminApi.post('/admin/hall-tickets/qr', { qrUrl: draftUrl, examUrl: draftExamUrl }),
    'QR link saved'
  );

  const saveExamLink = () => runAction(
    'save-exam',
    () => adminApi.post('/admin/hall-tickets/exam-link', { examUrl: draftExamUrl }),
    'Online Exam link updated for students'
  );

  const setReleased = (released) => {
    const action = released
      ? 'release Hall Tickets to all eligible students'
      : 'unrelease Hall Tickets (students will no longer see them)';
    if (!window.confirm(`Are you sure you want to ${action}?`)) return;
    runAction(
      released ? 'release' : 'unrelease',
      () => adminApi.post('/admin/hall-tickets/release', { released }),
      released ? 'Hall tickets released' : 'Hall tickets unreleased'
    );
  };

  if (loading) return <div className="adm-panel">Loading Hall Ticket release status…</div>;

  return (
    <>
      <div className="adm-header">
        <div>
          <h2>Hall Tickets</h2>
          <div className="sub">Manage the official GTST+ Hall Ticket QR link and student access</div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {release?.released ? (
            <button className="adm-btn danger" onClick={() => setReleased(false)} disabled={Boolean(busy)}>
              {busy === 'unrelease' ? 'Unreleasing…' : 'Unrelease Hall Tickets'}
            </button>
          ) : (
            <button
              className="adm-btn"
              onClick={() => setReleased(true)}
              disabled={Boolean(busy) || !release || !savedUrl || hasUnsavedLink}
              title={!savedUrl || hasUnsavedLink ? 'Save the QR link first' : undefined}
            >
              {busy === 'release' ? 'Releasing…' : 'Release Hall Tickets'}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="adm-panel" role="alert" style={{ color: '#b91c1c', marginBottom: 18 }}>
          {error}
          <button className="adm-btn ghost" onClick={loadRelease} style={{ marginLeft: 12 }}>Reload</button>
        </div>
      )}
      {notice && !error && (
        <div className="adm-panel" role="status" style={{ color: '#166534', marginBottom: 18 }}>✅ {notice}</div>
      )}

      {release && (
        <>
          <div className="adm-stat-grid">
            <div className={`adm-stat${release.released ? ' green' : ' orange'}`}>
              <div className="lbl">Release status</div>
              <div className="val">{release.released ? 'Released' : 'Not released'}</div>
              <div className="hint">{release.released ? 'Eligible students can view, download and print their ticket' : 'Students see “Hall Ticket Not Released Yet”'}</div>
            </div>
            <div className="adm-stat">
              <div className="lbl">Students with access</div>
              <div className="val">{release.accessCount}</div>
              <div className="hint">{release.released ? 'Currently able to open their ticket' : 'No one until released'}</div>
            </div>
            <div className="adm-stat">
              <div className="lbl">Eligible students</div>
              <div className="val">{release.eligibleCount}</div>
              <div className="hint">Successful payment and official Hall Ticket number</div>
            </div>
          </div>

          <div className="adm-panel">
            <h3>QR code link</h3>
            <p style={{ fontSize: 13, color: '#64748b', marginTop: 0 }}>
              Every Hall Ticket shows a QR code that opens this link. Save it, check the preview, then release.
              {release.released && ' Tickets are released, so a saved change reaches students on their next load.'}
            </p>
            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>
              <div className="adm-field" style={{ flex: '1 1 320px', minWidth: 0 }}>
                <label htmlFor="hall-ticket-qr-link">QR link</label>
                <input
                  id="hall-ticket-qr-link"
                  type="url"
                  value={qrUrl}
                  maxLength={2048}
                  placeholder="https://example.org/verify-hall-ticket"
                  onChange={(event) => { setQrUrl(event.target.value); setNotice(''); }}
                  disabled={Boolean(busy)}
                />
                {draftUrl && !draftValid && (
                  <div style={{ color: '#b91c1c', fontSize: 12, marginTop: 6 }}>Enter a full link starting with http:// or https://</div>
                )}
                {hasUnsavedLink && draftValid && (
                  <div style={{ color: '#b45309', fontSize: 12, marginTop: 6 }}>Unsaved change — students still get the saved link.</div>
                )}
                <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
                  <button className="adm-btn" onClick={saveQrLink} disabled={Boolean(busy) || !draftValid || !hasUnsavedLink}>
                    {busy === 'save' ? 'Saving…' : (release.released ? 'Save & update for students' : 'Save QR link')}
                  </button>
                  {hasUnsavedLink && savedUrl && (
                    <button className="adm-btn ghost" onClick={() => setQrUrl(savedUrl)} disabled={Boolean(busy)}>Discard change</button>
                  )}
                </div>
                {savedUrl && (
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 12, overflowWrap: 'anywhere' }}>
                    Saved link: <a href={savedUrl} target="_blank" rel="noreferrer">{savedUrl}</a>
                  </div>
                )}
              </div>
              <div style={{ textAlign: 'center', flex: '0 0 auto' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 8 }}>
                  {hasUnsavedLink ? 'Preview (unsaved)' : 'Preview'}
                </div>
                <div style={{ width: 168, minHeight: 168, padding: 6, border: '1px solid #e2e8f0', borderRadius: 10, background: '#fff', display: 'grid', placeItems: 'center' }}>
                  {draftValid
                    ? <QRCodeImage value={draftUrl} size={156} label="Hall Ticket QR code preview" />
                    : <div style={{ fontSize: 12, color: '#94a3b8', padding: 12 }}>Enter a valid link to preview the QR code</div>}
                </div>
              </div>
            </div>
          </div>

          <div className="adm-panel">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 8 }}>
              <div>
                <h3 style={{ margin: '0 0 6px', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <i className="fas fa-laptop-code" style={{ color: '#2563eb' }} /> Online Exam Portal Link
                </h3>
                <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>
                  Enter any test link (Google Form, external portal, mock test platform). Clicking <strong>"Start Exam"</strong> on the student dashboard (<a href="/student/dashboard#onlineexam" target="_blank" rel="noreferrer">/student/dashboard</a>) dynamically triggers this URL.
                </p>
              </div>
              {savedExamUrl && (
                <a
                  href={savedExamUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="adm-btn ghost"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12 }}
                >
                  Test Link <i className="fas fa-external-link-alt" />
                </a>
              )}
            </div>

            <div style={{ marginTop: 16 }}>
              <div className="adm-field">
                <label htmlFor="student-online-exam-link">Exam URL / Start Exam Trigger Link</label>
                <input
                  id="student-online-exam-link"
                  type="url"
                  value={examUrl}
                  maxLength={2048}
                  placeholder="https://exam.givelaurelsfoundation.com/portal or any custom test link"
                  onChange={(event) => { setExamUrl(event.target.value); setNotice(''); }}
                  disabled={Boolean(busy)}
                />
                {draftExamUrl && !draftExamValid && (
                  <div style={{ color: '#b91c1c', fontSize: 12, marginTop: 6 }}>
                    Enter a full link starting with http:// or https://
                  </div>
                )}
                {hasUnsavedExamLink && draftExamValid && (
                  <div style={{ color: '#b45309', fontSize: 12, marginTop: 6 }}>
                    Unsaved change — click Save Exam Link to update for all students.
                  </div>
                )}
                <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
                  <button
                    className="adm-btn"
                    onClick={saveExamLink}
                    disabled={Boolean(busy) || !draftExamValid || !hasUnsavedExamLink}
                  >
                    {busy === 'save-exam' ? 'Saving…' : 'Save Exam Link'}
                  </button>
                  {hasUnsavedExamLink && savedExamUrl && (
                    <button
                      className="adm-btn ghost"
                      onClick={() => setExamUrl(savedExamUrl)}
                      disabled={Boolean(busy)}
                    >
                      Discard change
                    </button>
                  )}
                </div>
                {savedExamUrl ? (
                  <div style={{ fontSize: 12, color: '#166534', marginTop: 12, overflowWrap: 'anywhere', background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '8px 14px', borderRadius: 8 }}>
                    ✅ <strong>Active link:</strong> When students click "Start Exam", they are directed to: <a href={savedExamUrl} target="_blank" rel="noreferrer" style={{ fontWeight: 700, color: '#15803d' }}>{savedExamUrl}</a>
                  </div>
                ) : (
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 12, background: '#f8fafc', padding: '8px 12px', borderRadius: 8 }}>
                    ℹ️ No custom link configured yet. Students will open the default exam portal.
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="adm-panel">
            <h3>Status and history</h3>
            <div className="adm-field-grid">
              <div className="adm-field">
                <label>Last released</label>
                <div>{formatDateTime(release.releasedAt, 'Never released')}{release.releasedBy ? ` · ${release.releasedBy}` : ''}</div>
              </div>
              <div className="adm-field">
                <label>Last unreleased</label>
                <div>{formatDateTime(release.unreleasedAt)}{release.unreleasedBy ? ` · ${release.unreleasedBy}` : ''}</div>
              </div>
              <div className="adm-field">
                <label>QR link last updated</label>
                <div>{formatDateTime(release.qrUpdatedAt)}{release.qrUpdatedBy ? ` · ${release.qrUpdatedBy}` : ''}</div>
              </div>
              <div className="adm-field">
                <label>Exam link last updated</label>
                <div>{formatDateTime(release.examUpdatedAt, 'Default')}{release.examUpdatedBy ? ` · ${release.examUpdatedBy}` : ''}</div>
              </div>
            </div>
            <p style={{ fontSize: 12, color: '#64748b', marginTop: 14 }}>
              Only students with a successful payment and an assigned official Hall Ticket number can open their ticket, and only while released.
              Unreleasing hides tickets immediately without changing any registration, payment or Hall Ticket number.
            </p>
          </div>
        </>
      )}
    </>
  );
};

export default AdminHallTickets;
