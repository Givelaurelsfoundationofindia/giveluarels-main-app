import React from 'react';

// variant: 'primary' | 'secondary' | 'danger' | 'ghost'
export default function MobileButton({
  children,
  variant = 'primary',
  loading = false,
  disabled = false,
  type = 'button',
  onClick,
  icon,
  className = '',
  ...rest
}) {
  return (
    <button
      type={type}
      className={`mobile-btn mobile-btn--${variant} ${className}`}
      disabled={disabled || loading}
      onClick={onClick}
      {...rest}
    >
      {loading ? (
        <span className="mobile-spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
      ) : (
        <>
          {icon}
          {children}
        </>
      )}
    </button>
  );
}
