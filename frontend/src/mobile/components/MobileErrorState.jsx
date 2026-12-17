import React from 'react';
import MobileButton from './MobileButton';

const PRESETS = {
  error: { icon: '⚠️', title: 'Something went wrong', message: 'Please try again.' },
  offline: { icon: '📶', title: 'No internet connection', message: 'Check your connection and try again.' },
  sessionExpired: { icon: '🔒', title: 'Session expired', message: 'Please log in again to continue.' },
};

// kind: 'error' | 'offline' | 'sessionExpired'
export default function MobileErrorState({ kind = 'error', title, message, onRetry, retryLabel = 'Retry' }) {
  const preset = PRESETS[kind] || PRESETS.error;
  return (
    <div className="mobile-state">
      <div className="mobile-state-icon" aria-hidden="true">{preset.icon}</div>
      <p className="mobile-text-section-title">{title || preset.title}</p>
      <p className="mobile-text-caption">{message || preset.message}</p>
      {onRetry && (
        <MobileButton variant="secondary" onClick={onRetry} style={{ width: 'auto', minWidth: 140 }}>
          {retryLabel}
        </MobileButton>
      )}
    </div>
  );
}
