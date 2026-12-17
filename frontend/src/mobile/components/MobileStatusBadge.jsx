import React from 'react';

// Maps the actual payment/registration status vocabulary already used by
// the backend and StudentDashboard.jsx (see its status switch at
// frontend/src/pages/student/StudentDashboard.jsx:726-759) to a badge —
// no new status values invented here.
const STATUS_MAP = {
  SUCCESS: { variant: 'success', label: 'Successful' },
  COMPLETED: { variant: 'success', label: 'Completed' },
  FAILED: { variant: 'error', label: 'Failed' },
  CANCELLED: { variant: 'error', label: 'Cancelled' },
  INITIATED: { variant: 'warning', label: 'Processing' },
  CREATED: { variant: 'warning', label: 'Pending' },
  PENDING: { variant: 'warning', label: 'Pending' },
};

export default function MobileStatusBadge({ status, label }) {
  const preset = STATUS_MAP[String(status || '').toUpperCase()] || { variant: 'neutral', label: status || 'Unknown' };
  return (
    <span className={`mobile-badge mobile-badge--${preset.variant}`}>
      {label || preset.label}
    </span>
  );
}
