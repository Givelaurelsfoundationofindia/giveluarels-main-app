import React from 'react';
import MobileModal from './MobileModal';
import MobileButton from './MobileButton';

// A preset composed on top of MobileModal rather than a separate
// implementation — the brief asks not to duplicate a component when an
// existing one already solves the problem cleanly.
export default function MobileConfirmationDialog({
  open,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm,
  onCancel,
}) {
  return (
    <MobileModal open={open} onClose={onCancel} title={title}>
      {message && <p className="mobile-text-body" style={{ marginBottom: 20 }}>{message}</p>}
      <div style={{ display: 'flex', gap: 12 }}>
        <MobileButton variant="secondary" onClick={onCancel}>{cancelLabel}</MobileButton>
        <MobileButton variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>{confirmLabel}</MobileButton>
      </div>
    </MobileModal>
  );
}
