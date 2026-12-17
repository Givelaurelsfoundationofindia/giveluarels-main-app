import React from 'react';
import { MobileInput, MobileSelect, MobileDatePicker } from '../../components';
import { GENDERS, CLASS_OPTIONS } from '../constants';

// Shared between the student self-registration wizard (Phase 4 Group B)
// and the BDM registration wizard (Group F) - same fields, same backend
// column names (full_name, gender, dob, student_class via toDbFields()
// in backend/src/services/registrationService.js).
//
// `identityLocked` / `additionalLocked` are only ever passed true from the
// student self-registration wizard (MobileApplication.jsx) - the BDM wizard
// never passes them, so BDM-entered students stay fully editable.
// identityLocked: name/DOB were captured at Sign Up - never editable here.
// additionalLocked: gender/class are editable once (first save), then
// locked in sync with whatever's on file, same as the desktop Register.js.
export default function StepStudentDetails({ data, onChange, errors = {}, identityLocked = false, additionalLocked = false }) {
  return (
    <div>
      <p className="mobile-text-section-title" style={{ marginBottom: 16 }}>Student Details</p>
      <MobileInput label="Full Name *" placeholder="As per Aadhaar" value={data.fullName || ''} error={errors.fullName} onChange={(e) => onChange('fullName', e.target.value)} readOnly={identityLocked} className={identityLocked ? 'mobile-input--locked' : ''} />
      <MobileSelect label="Gender *" placeholder="Select gender" options={GENDERS} value={data.gender || ''} error={errors.gender} onChange={(e) => onChange('gender', e.target.value)} disabled={additionalLocked} className={additionalLocked ? 'mobile-select--locked' : ''} />
      <MobileDatePicker label="Date of Birth *" value={data.dob || ''} error={errors.dob} onChange={(e) => onChange('dob', e.target.value)} readOnly={identityLocked} className={identityLocked ? 'mobile-input--locked' : ''} />
      <MobileSelect label="Class *" placeholder="Select class" options={CLASS_OPTIONS} value={data.studentClass || ''} error={errors.studentClass} onChange={(e) => onChange('studentClass', e.target.value)} disabled={additionalLocked} className={additionalLocked ? 'mobile-select--locked' : ''} />
    </div>
  );
}
