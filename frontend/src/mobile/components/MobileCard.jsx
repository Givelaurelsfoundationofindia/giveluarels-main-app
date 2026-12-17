import React from 'react';

export default function MobileCard({ title, action, children, className = '', ...rest }) {
  return (
    <div className={`mobile-card ${className}`} {...rest}>
      {(title || action) && (
        <div className="mobile-card-header">
          {title && <h3 className="mobile-text-section-title">{title}</h3>}
          {action}
        </div>
      )}
      {children}
    </div>
  );
}
