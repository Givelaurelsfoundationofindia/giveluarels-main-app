import { parseDob } from '../../utils/dateUtils';

// Client-side mirror of the shape of backend/src/utils/validate.js's
// rules (format-level only - the Verhoeff Aadhaar checksum is not
// reimplemented here, the backend is authoritative for that and returns
// a clear rejection message on save-step if it's wrong). This gives
// immediate inline feedback for the common mistakes without duplicating
// the backend's full validation logic.
const NAME_RE = /^[A-Za-z][A-Za-z .''-]{1,79}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateStudentDetails(d) {
  const e = {};
  if (!d.fullName || !NAME_RE.test(d.fullName.trim())) e.fullName = 'Enter a valid full name (letters only, min 2 characters)';
  if (!d.gender) e.gender = 'Please select a gender';
  if (!d.dob || !parseDob(d.dob)) e.dob = 'Please select a valid date of birth';
  if (!d.studentClass) e.studentClass = 'Please select a class';
  return e;
}

export function validateParentDetails(d) {
  const e = {};
  if (!d.parentName || !NAME_RE.test(d.parentName.trim())) e.parentName = 'Enter a valid parent/guardian name';
  if (!/^[6-9]\d{9}$/.test(d.mobile || '')) e.mobile = 'Enter a valid 10-digit mobile number';
  if (!EMAIL_RE.test(d.email || '')) e.email = 'Enter a valid email address';
  return e;
}

export function validateSchoolDetails(d) {
  const e = {};
  if (!d.schoolType) e.schoolType = 'Please select a school type';
  if (!d.schoolName || d.schoolName.trim().length < 2) e.schoolName = 'Enter the school name';
  if (!d.schoolAddress || d.schoolAddress.trim().length < 5) e.schoolAddress = 'Enter the school address';
  return e;
}

export function validateAddress(d) {
  const e = {};
  if (!d.cityVillage || d.cityVillage.trim().length < 2) e.cityVillage = 'Enter your city/village';
  if (!d.state) e.state = 'Please select a state';
  if (!d.district || d.district.trim().length < 2) e.district = 'Enter your district';
  if (!/^[1-9]\d{5}$/.test(d.pincode || '')) e.pincode = 'Enter a valid 6-digit PIN code';
  return e;
}

export function validateDocuments(d, { requireOrphanCert = false } = {}) {
  const e = {};
  if (!d.photoUrl) e.photoUrl = 'Student photo is required';
  if (!d.aadhaarUrl) e.aadhaarUrl = 'Aadhaar document is required';
  if (requireOrphanCert && !d.orphanCertificateUrl) e.orphanCertificateUrl = 'Orphan Certificate is required';
  if (!d.declaration) e.declaration = 'Please accept the declaration to continue';
  return e;
}

export const hasErrors = (errs) => Object.keys(errs).length > 0;
