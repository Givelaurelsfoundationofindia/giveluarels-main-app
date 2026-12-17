// Field normalisation helpers.
//
// The frontend historically used three different names for the class field
// (studentClass / classLevel / class) and two DOB formats (DD/MM/YYYY and
// YYYY-MM-DD). The DB stores canonical values; every API response includes
// all aliases so any page keeps working.

const GOVERNMENT_FEE = 99;
const PRIVATE_FEE = 299;

function normalizeDob(input) {
  if (!input) return null;
  const s = String(input).trim();
  // DD/MM/YYYY -> YYYY-MM-DD
  const dmy = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  // Already ISO (or ISO datetime)
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  return null;
}

function dobToDisplay(isoDate) {
  if (!isoDate) return '';
  const m = String(isoDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(isoDate);
}

function normalizeSchoolType(input) {
  const s = String(input || '').toLowerCase();
  if (s.includes('gov')) return 'Government School';
  if (s.includes('priv')) return 'Private School';
  return input || null;
}

function feeForSchoolType(schoolType) {
  const s = String(schoolType || '').toLowerCase();
  if (s.includes('orphan')) return 0;
  if (s.includes('priv')) return PRIVATE_FEE;
  return GOVERNMENT_FEE;
}

function digitsOnly(v, max) {
  const d = String(v || '').replace(/\D/g, '');
  return max ? d.slice(0, max) : d;
}

const isValidAadhaar = (v) => /^[2-9]\d{11}$/.test(String(v || ''));
const isValidMobile = (v) => /^[6-9]\d{9}$/.test(String(v || ''));

function maskMobile(mobile) {
  const m = String(mobile || '');
  return m.length === 10 ? `XXXXXX${m.slice(6)}` : 'XXXXXXXXXX';
}

// Map a registrations DB row -> the API shape the frontend expects (all aliases included)
function mapRegistration(row) {
  if (!row) return null;
  return {
    registrationId: row.registration_id,
    aadhaarNumber: row.aadhaar_number,
    fullName: row.full_name,
    firstName: row.full_name ? row.full_name.split(' ')[0] : '',
    lastName: row.full_name ? row.full_name.split(' ').slice(1).join(' ') : '',
    gender: row.gender,
    dob: dobToDisplay(row.dob),          // DD/MM/YYYY (registration form format)
    dateOfBirth: row.dob,                // ISO
    studentClass: row.student_class,
    classLevel: row.student_class,
    class: row.student_class,
    parentName: row.parent_name,
    fatherName: row.parent_name,
    mobile: row.mobile,
    email: row.email,
    referralNumber: row.referral_number,
    schoolType: row.school_type,
    schoolName: row.school_name,
    schoolAddress: row.school_address,
    cityVillage: row.city_village,
    state: row.state,
    district: row.district,
    pincode: row.pincode,
    medium: row.medium,
    declaration: row.declaration,
    termsAccepted: row.terms_accepted,
    mobileVerified: row.mobile_verified,
    photoUrl: row.photo_url,
    aadhaarUrl: row.aadhaar_url,
    orphanCertificateUrl: row.orphan_certificate_url,
    txnid: row.txnid,
    amount: row.amount,
    paymentStatus: row.payment_status,
    paymentMethod: row.payment_method || 'ONLINE',
    registeredByRole: row.registered_by_role || 'STUDENT',
    registeredByBdmId: row.registered_by_bdm_id || null,
    easepayId: row.easepay_id,
    hallTicketNumber: row.hall_ticket_number,
    mockHallTicketNumber: row.mock_hall_ticket_number,
    stepCompletedBasic: row.step_completed_basic,
    stepCompletedDocuments: row.step_completed_documents,
    stepCompletedPayment: row.step_completed_payment,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

module.exports = {
  GOVERNMENT_FEE,
  PRIVATE_FEE,
  normalizeDob,
  dobToDisplay,
  normalizeSchoolType,
  feeForSchoolType,
  digitsOnly,
  isValidAadhaar,
  isValidMobile,
  maskMobile,
  mapRegistration,
};
