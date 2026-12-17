import React from 'react';

export default function MobileInput({ label, error, id, className = '', ...rest }) {
  const inputId = id || `mobile-input-${label ? label.replace(/\s+/g, '-').toLowerCase() : Math.random().toString(36).slice(2)}`;
  return (
    <div className="mobile-field">
      {label && <label className="mobile-field-label" htmlFor={inputId}>{label}</label>}
      <input
        id={inputId}
        className={`mobile-input ${error ? 'mobile-input--error' : ''} ${className}`}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : undefined}
        {...rest}
      />
      {error && <p id={`${inputId}-error`} className="mobile-text-error" style={{ marginTop: 6 }}>{error}</p>}
    </div>
  );
}
