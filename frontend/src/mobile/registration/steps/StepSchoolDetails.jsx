import React from 'react';
import { MobileInput, MobileSelect } from '../../components';
import { SCHOOL_TYPES, BDM_SCHOOL_TYPES } from '../constants';

// schoolTypeOptions defaults to the public self-registration list;
// the BDM wizard (Group F) passes BDM_SCHOOL_TYPES to also offer
// "Orphan Student" - the backend only ever accepts that value when the
// caller is an authenticated BDM (see BDM_SCHOOL_TYPES usage in
// registrationService.toDbFields), so offering it here for students
// would just be rejected server-side; simplest to not offer it at all.
export default function StepSchoolDetails({ data, onChange, errors = {}, allowOrphan = false }) {
  const options = allowOrphan ? BDM_SCHOOL_TYPES : SCHOOL_TYPES;
  return (
    <div>
      <p className="mobile-text-section-title" style={{ marginBottom: 16 }}>School Details</p>
      <MobileSelect label="School Type *" placeholder="Select school type" options={options} value={data.schoolType || ''} error={errors.schoolType} onChange={(e) => onChange('schoolType', e.target.value)} />
      <MobileInput label="School Name *" value={data.schoolName || ''} error={errors.schoolName} onChange={(e) => onChange('schoolName', e.target.value)} />
      <MobileInput label="School Address *" value={data.schoolAddress || ''} error={errors.schoolAddress} onChange={(e) => onChange('schoolAddress', e.target.value)} />
      <MobileInput label="Medium of Instruction" placeholder="e.g. English, Telugu" value={data.medium || ''} onChange={(e) => onChange('medium', e.target.value)} />
    </div>
  );
}
