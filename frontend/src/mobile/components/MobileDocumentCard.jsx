import React from 'react';
import MobileStatusBadge from './MobileStatusBadge';

export default function MobileDocumentCard({ name, thumbnailUrl, status = 'PENDING', onView, onRemove }) {
  return (
    <div className="mobile-doc-card">
      {thumbnailUrl ? (
        <img className="mobile-doc-thumb" src={thumbnailUrl} alt="" />
      ) : (
        <div className="mobile-doc-thumb" aria-hidden="true" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>📄</div>
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p className="mobile-text-body" style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</p>
        <MobileStatusBadge status={status} />
      </div>
      {onView && (
        <button type="button" className="mobile-header-icon-btn" style={{ color: 'var(--mobile-primary)' }} onClick={onView} aria-label="View document">👁</button>
      )}
      {onRemove && (
        <button type="button" className="mobile-header-icon-btn" style={{ color: 'var(--mobile-error)' }} onClick={onRemove} aria-label="Remove document">✕</button>
      )}
    </div>
  );
}
