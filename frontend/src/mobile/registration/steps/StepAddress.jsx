import React from 'react';
import { MobileInput, MobileSelect } from '../../components';
import { STATES } from '../constants';

export default function StepAddress({ data, onChange, errors = {} }) {
  return (
    <div>
      <p className="mobile-text-section-title" style={{ marginBottom: 16 }}>Address</p>
      <MobileInput label="City / Village *" value={data.cityVillage || ''} error={errors.cityVillage} onChange={(e) => onChange('cityVillage', e.target.value)} />
      <MobileSelect label="State *" placeholder="Select state" options={STATES} value={data.state || ''} error={errors.state} onChange={(e) => onChange('state', e.target.value)} />
      <MobileInput label="District *" value={data.district || ''} error={errors.district} onChange={(e) => onChange('district', e.target.value)} />
      <MobileInput label="PIN Code *" inputMode="numeric" maxLength={6} value={data.pincode || ''} error={errors.pincode} onChange={(e) => onChange('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))} />
    </div>
  );
}
