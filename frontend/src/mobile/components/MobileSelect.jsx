import React from 'react';

// Wraps a native <select> deliberately — Android's own picker UI handles
// touch/keyboard correctly for free, no custom dropdown/overlay needed.
export default function MobileSelect({ label, error, id, options = [], placeholder, className = '', ...rest }) {
  const selectId = id || `mobile-select-${label ? label.replace(/\s+/g, '-').toLowerCase() : Math.random().toString(36).slice(2)}`;
  return (
    <div className="mobile-field">
      {label && <label className="mobile-field-label" htmlFor={selectId}>{label}</label>}
      <select
        id={selectId}
        className={`mobile-select ${error ? 'mobile-select--error' : ''} ${className}`}
        aria-invalid={Boolean(error)}
        {...rest}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => {
          const value = typeof opt === 'string' ? opt : opt.value;
          const text = typeof opt === 'string' ? opt : opt.label;
          return <option key={value} value={value}>{text}</option>;
        })}
      </select>
      {error && <p className="mobile-text-error" style={{ marginTop: 6 }}>{error}</p>}
    </div>
  );
}
