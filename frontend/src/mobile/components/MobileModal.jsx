import React, { useEffect } from 'react';
import { pushModalClose, popModalClose } from '../utils/modalBackStack';

export default function MobileModal({ open, onClose, title, children }) {
  // Registers with the shared back-button stack only while actually open,
  // so the Android hardware back button closes this modal first instead
  // of navigating the page underneath it (see modalBackStack.js / App.js).
  useEffect(() => {
    if (!open) return undefined;
    pushModalClose(onClose);
    return () => popModalClose(onClose);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="mobile-modal-overlay" onClick={onClose}>
      <div
        className="mobile-modal-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mobile-modal-handle" />
        {title && <h3 className="mobile-text-screen-title" style={{ marginBottom: 16 }}>{title}</h3>}
        {children}
      </div>
    </div>
  );
}
