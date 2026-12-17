import React from 'react';
import { MobileInput, MobileCard } from '../../components';

export default function StepReview({ data, onChange, feeLabel }) {
  return (
    <div>
      <p className="mobile-text-section-title" style={{ marginBottom: 16 }}>Referral & Review</p>
      <MobileInput label="Referral Code (optional)" placeholder="Enter referral code, if any" value={data.referralNumber || ''} onChange={(e) => onChange('referralNumber', e.target.value)} />

      <MobileCard title="Review Your Details">
        <Row label="Name" value={data.fullName} />
        <Row label="Gender" value={data.gender} />
        <Row label="Date of Birth" value={data.dob} />
        <Row label="Class" value={data.studentClass} />
        <Row label="Parent/Guardian" value={data.parentName} />
        <Row label="Mobile" value={data.mobile} />
        <Row label="Email" value={data.email} />
        <Row label="School Type" value={data.schoolType} />
        <Row label="School" value={data.schoolName} />
        <Row label="City/Village" value={data.cityVillage} />
        <Row label="State" value={data.state} />
        <Row label="District" value={data.district} />
        <Row label="PIN Code" value={data.pincode} />
      </MobileCard>

      {feeLabel && (
        <MobileCard title="Examination Fee">
          <p className="mobile-text-body" style={{ fontWeight: 700, fontSize: 18 }}>{feeLabel}</p>
        </MobileCard>
      )}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--mobile-border)' }}>
      <span className="mobile-text-caption">{label}</span>
      <span className="mobile-text-body" style={{ fontWeight: 600, textAlign: 'right' }}>{value || '—'}</span>
    </div>
  );
}
