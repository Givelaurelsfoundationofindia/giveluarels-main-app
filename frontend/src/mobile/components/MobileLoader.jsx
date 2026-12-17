import React from 'react';

export default function MobileLoader({ label = 'Loading…' }) {
  return (
    <div className="mobile-loader-wrap" role="status" aria-live="polite">
      <div className="mobile-spinner" />
      {label && <p className="mobile-text-caption">{label}</p>}
    </div>
  );
}
