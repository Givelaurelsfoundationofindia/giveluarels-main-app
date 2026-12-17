import React from 'react';

// Wraps native <input type="date"> deliberately — Android already provides
// its own native date picker for this input type. Reimplementing a custom
// calendar widget is exactly the kind of thing the original brief flagged
// as a common mobile-web failure point ("broken date pickers").
export default function MobileDatePicker({ label, error, id, className = '', ...rest }) {
  const inputId = id || `mobile-date-${label ? label.replace(/\s+/g, '-').toLowerCase() : Math.random().toString(36).slice(2)}`;
  return (
    <div className="mobile-field">
      {label && <label className="mobile-field-label" htmlFor={inputId}>{label}</label>}
      <input
        id={inputId}
        type="date"
        className={`mobile-input ${error ? 'mobile-input--error' : ''} ${className}`}
        aria-invalid={Boolean(error)}
        {...rest}
      />
      {error && <p className="mobile-text-error" style={{ marginTop: 6 }}>{error}</p>}
    </div>
  );
}
