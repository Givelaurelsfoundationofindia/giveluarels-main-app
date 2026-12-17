import React from 'react';

// Shared between the student (Group B) and BDM (Group F) registration
// wizards - a compact dot/number progress indicator, not full labels,
// to stay legible at 360px width.
export default function WizardStepper({ steps, current }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', marginBottom: 20 }}>
      {steps.map((label, i) => (
        <React.Fragment key={label}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <div
              style={{
                width: 26, height: 26, borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 12, fontWeight: 700,
                background: i <= current ? 'var(--mobile-primary)' : 'var(--mobile-border)',
                color: i <= current ? '#fff' : 'var(--mobile-text-muted)',
              }}
            >
              {i < current ? '✓' : i + 1}
            </div>
          </div>
          {i < steps.length - 1 && (
            <div style={{ flex: 1, height: 2, background: i < current ? 'var(--mobile-primary)' : 'var(--mobile-border)', margin: '0 2px' }} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}
