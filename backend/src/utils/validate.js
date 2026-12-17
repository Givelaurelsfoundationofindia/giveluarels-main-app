// Server-side input validation & sanitisation.
// The frontend validates too, but nothing here trusts the client.

const { HttpError } = require('../middleware/errorHandler');

// ── Verhoeff checksum (the actual algorithm Aadhaar numbers use) ──────────
const D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];
const P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

function verhoeffValid(numStr) {
  let c = 0;
  const digits = String(numStr).split('').reverse().map(Number);
  for (let i = 0; i < digits.length; i++) {
    c = D[c][P[i % 8][digits[i]]];
  }
  return c === 0;
}

// ── Aadhaar ───────────────────────────────────────────────────────────────
function assertValidAadhaar(aadhaar) {
  const a = String(aadhaar || '').replace(/\D/g, '');
  if (!/^[2-9]\d{11}$/.test(a)) {
    throw new HttpError(400, 'Aadhaar number must be 12 digits and cannot start with 0 or 1');
  }
  if (/^(\d)\1{11}$/.test(a)) {
    throw new HttpError(400, 'Invalid Aadhaar number');
  }
  if (!verhoeffValid(a)) {
    throw new HttpError(400, 'This is not a valid Aadhaar number — please check and re-enter');
  }
  return a;
}

// ── Simple field validators ───────────────────────────────────────────────
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_RE = /^[A-Za-z][A-Za-z .''-]{1,79}$/;

function cleanString(v, max = 300) {
  return String(v == null ? '' : v).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function assertMobile(mobile, label = 'Mobile number') {
  const m = String(mobile || '').replace(/\D/g, '');
  if (!/^[6-9]\d{9}$/.test(m)) throw new HttpError(400, `${label} must be a valid 10-digit Indian number`);
  if (/^(\d)\1{9}$/.test(m)) throw new HttpError(400, `${label} looks invalid`);
  return m;
}

function assertEmail(email) {
  const e = cleanString(email, 200).toLowerCase();
  if (!EMAIL_RE.test(e)) throw new HttpError(400, 'Please enter a valid email address');
  return e;
}

function assertName(value, label) {
  const v = cleanString(value, 80);
  if (!NAME_RE.test(v)) throw new HttpError(400, `${label} must contain only letters (min 2 characters)`);
  return v;
}

function assertPincode(pincode) {
  const p = String(pincode || '').replace(/\D/g, '');
  if (!/^[1-9]\d{5}$/.test(p)) throw new HttpError(400, 'PIN code must be a valid 6-digit code');
  return p;
}

// DOB must parse and give a plausible school-going age (8–20 years)
function assertDob(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    throw new HttpError(400, 'Date of birth must be a valid date (DD/MM/YYYY)');
  }
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== isoDate) {
    throw new HttpError(400, 'Date of birth is not a real calendar date');
  }
  const age = (Date.now() - d.getTime()) / (365.25 * 24 * 3600 * 1000);
  if (age < 8 || age > 20) {
    throw new HttpError(400, 'Date of birth must correspond to a student aged 8–20 years');
  }
  return isoDate;
}

function assertOneOf(value, allowed, label) {
  if (!allowed.includes(value)) {
    throw new HttpError(400, `${label} must be one of: ${allowed.join(', ')}`);
  }
  return value;
}

const GENDERS = ['Male', 'Female'];
const CLASSES = ['6', '7', '8', '9'];
const SCHOOL_TYPES = ['Government School', 'Private School'];
// Orphan Student is only offered in the BDM Portal, and only accepted
// server-side when the caller is an authenticated BDM (see
// registrationService.toDbFields, which picks between this and SCHOOL_TYPES
// based on `actor`) — the public self-registration form/API can never set
// it, so it can't be used to skip the exam fee outside a BDM-verified,
// certificate-required registration.
const BDM_SCHOOL_TYPES = [...SCHOOL_TYPES, 'Orphan Student'];
const STATES = ['Andhra Pradesh', 'Telangana', 'Kerala', 'Tamil Nadu', 'Karnataka'];

module.exports = {
  verhoeffValid,
  assertValidAadhaar,
  assertMobile,
  assertEmail,
  assertName,
  assertPincode,
  assertDob,
  assertOneOf,
  cleanString,
  GENDERS,
  CLASSES,
  SCHOOL_TYPES,
  BDM_SCHOOL_TYPES,
  STATES,
};
