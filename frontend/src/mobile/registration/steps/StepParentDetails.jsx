import React from 'react';
import { MobileInput } from '../../components';

// additionalLocked: only ever passed true from the student self-registration
// wizard once the basic step has already been saved once - never from the
// BDM wizard, which leaves these fully editable throughout.
export default function StepParentDetails({ data, onChange, errors = {}, mobileLocked = false, additionalLocked = false }) {
  return (
    <div>
      <p className="mobile-text-section-title" style={{ marginBottom: 16 }}>Parent Details</p>
      <MobileInput label="Parent/Guardian Name *" placeholder="Full name" value={data.parentName || ''} error={errors.parentName} onChange={(e) => onChange('parentName', e.target.value)} readOnly={additionalLocked} className={additionalLocked ? 'mobile-input--locked' : ''} />
      <MobileInput
        label="Mobile Number *"
        inputMode="numeric"
        maxLength={10}
        placeholder="10-digit mobile number"
        value={data.mobile || ''}
        error={errors.mobile}
        disabled={mobileLocked}
        className={mobileLocked ? 'mobile-input--locked' : ''}
        onChange={(e) => onChange('mobile', e.target.value.replace(/\D/g, '').slice(0, 10))}
      />
      <MobileInput label="Email *" type="email" placeholder="parent@example.com" value={data.email || ''} error={errors.email} onChange={(e) => onChange('email', e.target.value)} readOnly={additionalLocked} className={additionalLocked ? 'mobile-input--locked' : ''} />
    </div>
  );
}
