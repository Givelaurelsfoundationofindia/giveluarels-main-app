import React from 'react';

export default function MobileEmptyState({ icon = '📭', title, message, action }) {
  return (
    <div className="mobile-state">
      <div className="mobile-state-icon" aria-hidden="true">{icon}</div>
      {title && <p className="mobile-text-section-title">{title}</p>}
      {message && <p className="mobile-text-caption">{message}</p>}
      {action}
    </div>
  );
}
