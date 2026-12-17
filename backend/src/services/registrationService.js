const { supabase, BUCKETS, extractStoragePath, resolveMediaUrl } = require('../config/supabase');
const { nextRegistrationId } = require('../utils/ids');
const {
  normalizeDob,
  normalizeSchoolType,
  feeForSchoolType,
  digitsOnly,
  isValidAadhaar,
  mapRegistration,
} = require('../utils/normalize');
const { HttpError } = require('../middleware/errorHandler');
const { EXAM_SCHEDULE } = require('../config/examSchedule');
const { signToken } = require('../middleware/auth');
const {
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
} = require('../utils/validate');

// Every response that includes photoUrl/aadhaarUrl/orphanCertificateUrl must
// go through this so the frontend always gets a fresh, working signed link
// instead of a stale token or a bare, unusable storage path.
async function withResolvedMedia(mapped) {
  if (!mapped) return mapped;
  const [photoUrl, aadhaarUrl, orphanCertificateUrl] = await Promise.all([
    resolveMediaUrl(BUCKETS.photos, mapped.photoUrl),
    resolveMediaUrl(BUCKETS.documents, mapped.aadhaarUrl),
    resolveMediaUrl(BUCKETS.documents, mapped.orphanCertificateUrl),
  ]);
  return {
    ...mapped,
    photoUrl: photoUrl || mapped.photoUrl || null,
    aadhaarUrl: aadhaarUrl || mapped.aadhaarUrl || null,
    orphanCertificateUrl: orphanCertificateUrl || mapped.orphanCertificateUrl || null,
  };
}

// registrations has three unique columns (aadhaar_number, registration_id,
// hall_ticket_number). A Postgres unique-violation error's top-level message
// alone doesn't say which one fired - the constraint name and offending
// value live in error.details ("Key (registration_id)=(GTST26100063) already
// exists.") as well as in the constraint name inside error.message. Without
// checking this, a registration_id collision (e.g. the sequence falling
// behind existing rows after a reset - see nextRegistrationId()) gets
// misreported as an Aadhaar duplicate even though no such Aadhaar exists.
function uniqueViolationColumn(error) {
  if (!error || error.code !== '23505') return null;
  const detail = `${error.message || ''} ${error.details || ''}`;
  if (/aadhaar_number/i.test(detail)) return 'aadhaar_number';
  if (/registration_id/i.test(detail)) return 'registration_id';
  if (/hall_ticket_number/i.test(detail)) return 'hall_ticket_number';
  return 'unknown';
}

async function findByRegistrationId(registrationId) {
  const { data, error } = await supabase
    .from('registrations')
    .select('*')
    .eq('registration_id', registrationId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

async function findByAadhaar(aadhaarNumber) {
  const { data, error } = await supabase
    .from('registrations')
    .select('*')
    .eq('aadhaar_number', aadhaarNumber)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

async function assertRegistrationOpen() {
  const { data, error } = await supabase
    .from('settings')
    .select('value')
    .eq('key', 'registration')
    .maybeSingle();
  if (error) throw new Error(error.message);

  const settings = data?.value || {};
  const closesOn = settings.closesOn || EXAM_SCHEDULE.registrationCloses;
  const closesAt = new Date(`${closesOn}T23:59:59.999+05:30`).getTime();
  if (settings.open === false || Number.isNaN(closesAt) || Date.now() > closesAt) {
    throw new HttpError(409, 'Registration is closed for this examination schedule');
  }
}


// Maps the frontend save-step `data` object -> DB columns.
// Every present field is validated & sanitised — nothing client-sent is trusted.
// `actor` (BDM or null) decides which school types are legal — see
// BDM_SCHOOL_TYPES in validate.js: 'Orphan Student' is only ever accepted
// when a BDM is the one submitting.
function toDbFields(d, actor = null) {
  const out = {};
  const set = (col, val) => {
    if (val !== undefined && val !== null && val !== '') out[col] = val;
  };
  set('aadhaar_number', digitsOnly(d.aadhaarNumber, 12));
  if (d.fullName) out.full_name = assertName(d.fullName, 'Full name');
  if (d.gender) out.gender = assertOneOf(d.gender, GENDERS, 'Gender');
  const dobIso = normalizeDob(d.dob || d.dateOfBirth);
  if (dobIso) out.dob = assertDob(dobIso);
  const cls = d.studentClass || d.classLevel || d.class;
  if (cls) out.student_class = assertOneOf(String(cls), CLASSES, 'Class');
  if (d.parentName || d.fatherName) out.parent_name = assertName(d.parentName || d.fatherName, 'Parent name');
  if (d.mobile) out.mobile = assertMobile(d.mobile);
  if (d.email) out.email = assertEmail(d.email);
  if (d.referralNumber !== undefined) out.referral_number = cleanString(d.referralNumber, 40) || null;
  if (d.schoolType) {
    const allowedSchoolTypes = actor && actor.role === 'BDM' ? BDM_SCHOOL_TYPES : SCHOOL_TYPES;
    out.school_type = assertOneOf(normalizeSchoolType(d.schoolType), allowedSchoolTypes, 'School type');
  }
  if (d.schoolName) out.school_name = cleanString(d.schoolName, 200);
  if (d.schoolAddress) out.school_address = cleanString(d.schoolAddress, 400);
  if (d.cityVillage) out.city_village = cleanString(d.cityVillage, 120);
  if (d.state) out.state = assertOneOf(cleanString(d.state, 40), STATES, 'State');
  if (d.district) out.district = cleanString(d.district, 80);
  if (d.pincode) out.pincode = assertPincode(d.pincode);
  if (d.medium) out.medium = cleanString(d.medium, 40);
  if (typeof d.declaration === 'boolean') out.declaration = d.declaration;
  if (typeof d.termsAccepted === 'boolean') out.terms_accepted = d.termsAccepted;
  if (typeof d.mobileVerified === 'boolean') out.mobile_verified = d.mobileVerified;
  // Store the bare storage path, not whatever signed/public URL the upload
  // step happened to hand back - the path is what stays valid forever; the
  // signed token in the URL expires. resolveMediaUrl() re-signs from this
  // path on every read.
  if (d.photoUrl) out.photo_url = cleanString(extractStoragePath(BUCKETS.photos, d.photoUrl), 500);
  if (d.aadhaarUrl) out.aadhaar_url = cleanString(extractStoragePath(BUCKETS.documents, d.aadhaarUrl), 500);
  if (d.orphanCertificateUrl) out.orphan_certificate_url = cleanString(extractStoragePath(BUCKETS.documents, d.orphanCertificateUrl), 500);
  return out;
}

const BASIC_REQUIRED = [
  ['full_name', 'Full name'], ['gender', 'Gender'], ['dob', 'Date of birth'],
  ['student_class', 'Class'], ['parent_name', 'Parent name'], ['mobile', 'Mobile number'],
  ['email', 'Email'], ['school_type', 'School type'], ['school_name', 'School name'],
  ['school_address', 'School address'], ['city_village', 'City/Village'],
  ['state', 'State'], ['district', 'District'], ['pincode', 'PIN code'],
];

// `actor` is only ever populated server-side by a requireBdm-authenticated
// route (backend/src/routes/bdm.routes.js) — never from anything the client
// sends. It does two things when present: (1) skips the ownerMobile
// ownership check below, because that check exists purely to stop an
// unauthenticated stranger who merely guessed a registrationId from
// hijacking someone else's record — a BDM already proved who they are via
// their own JWT, so the check doesn't apply; and (2) stamps who registered
// this student onto the row, so it shows up under that BDM's own dashboard
// and in the admin "Registered By" column.
async function saveStep({ registrationId, step, data, ownerMobile, actor = null }) {
  if (!step || !data) throw new HttpError(400, 'step and data are required');
  if (!['basic', 'documents', 'payment'].includes(step)) throw new HttpError(400, 'Unknown step');

  // Aadhaar is only ever entered/submitted by the user on the basic step —
  // real Aadhaar validation (format + repeated digits + Verhoeff checksum)
  // only applies there. The documents and payment steps identify an
  // already-created registration purely by registrationId and must not
  // require or re-validate an Aadhaar number: the client may not even have
  // one on hand at that point (e.g. a returning student who logged in
  // rather than just finished signup OTP — /auth/login's response doesn't
  // include it — landing straight on the documents step via "Continue
  // Registration"). If a later step does send one anyway, still validate it
  // rather than trust it blindly, but never require it.
  let aadhaar = null;
  if (step === 'basic') {
    aadhaar = assertValidAadhaar(data.aadhaarNumber);
    data.aadhaarNumber = aadhaar;
  } else if (data.aadhaarNumber) {
    aadhaar = assertValidAadhaar(data.aadhaarNumber);
    data.aadhaarNumber = aadhaar;
  }

  const fields = toDbFields(data, actor);

  // Resolve the existing row: by real registrationId first, then by Aadhaar
  // (only if one was actually supplied — see above). Legacy clients used to
  // send fake "REG-<timestamp>" ids — ignore those. Moved above the
  // step-specific checks below so the documents-step orphan certificate
  // check can fall back to the school type already on file (a resumed
  // "Continue" registration may not resend schoolType on this call).
  let existing = null;
  if (registrationId && !/^REG-\d+$/.test(registrationId)) {
    existing = await findByRegistrationId(registrationId);
  }
  if (!existing && aadhaar) existing = await findByAadhaar(aadhaar);

  // Documents/payment steps update an existing registration only — there's
  // no legitimate way to reach either without having completed the basic
  // step first, so failing to resolve one here means a stale/missing
  // registrationId, not a new registration to create.
  if (!existing && step !== 'basic') {
    throw new HttpError(400, 'Registration not found. Please complete the basic details step first.');
  }
  if (!existing && step === 'basic') await assertRegistrationOpen();

  // The basic step must be complete — no partial/fake submissions.
  // (The declaration checkbox lives on the documents tab, so it is only
  // required at that step.)
  if (step === 'basic') {
    for (const [col, label] of BASIC_REQUIRED) {
      if (!fields[col]) throw new HttpError(400, `${label} is required`);
    }
  }
  if (step === 'documents') {
    if (!fields.photo_url) throw new HttpError(400, 'Student photo is required');
    if (!fields.aadhaar_url) throw new HttpError(400, 'Aadhaar document upload is required');
    if (!fields.declaration) throw new HttpError(400, 'Please accept the declaration to continue');
    // Orphan Certificate is required only for Orphan Student registrations
    // (requirement #7) — not for Government/Private/any other school type.
    const effectiveSchoolType = fields.school_type || existing?.school_type;
    if (effectiveSchoolType === 'Orphan Student' && !(fields.orphan_certificate_url || existing?.orphan_certificate_url)) {
      throw new HttpError(400, 'Orphan Certificate upload is required for Orphan Student registrations');
    }
  }
  if (step === 'basic') fields.step_completed_basic = true;
  if (step === 'documents') fields.step_completed_documents = true;
  // 'payment' step just persists data before redirecting to the gateway;
  // step_completed_payment is only set by a verified payment.

  if (actor && actor.role === 'BDM') {
    // A BDM may create a brand-new registration, or continue one they
    // themselves started (basic -> documents), but never touch a record
    // that belongs to someone else — another BDM's, or a student's own
    // self-registration.
    if (existing && (existing.registered_by_role !== 'BDM' || existing.registered_by_bdm_id !== actor.bdmId)) {
      throw new HttpError(403, existing.registered_by_role === 'BDM'
        ? 'This registration belongs to a different BDM'
        : 'This Aadhaar number already has a self-registration on file — ask the student to log in directly instead');
    }
  } else {
    // Without this, anyone who knows (or enumerates) a registrationId could
    // overwrite someone else's registration - change their name, mobile,
    // Aadhaar number, even swap in their own photo/documents - with no proof
    // of ownership at all. Once a record has a mobile on file, editing it
    // requires proving you're the one who verified that mobile at signup.
    // A record with no mobile yet (freshly bootstrapped, still being claimed)
    // is trust-on-first-use, same as before.
    if (existing && existing.mobile) {
      const suppliedOwnerMobile = digitsOnly(ownerMobile, 10);
      if (!suppliedOwnerMobile || suppliedOwnerMobile !== existing.mobile) {
        throw new HttpError(403, 'This registration belongs to a different mobile number');
      }
    }
  }

  if (existing) {
    const { data: updated, error } = await supabase
      .from('registrations')
      .update({ ...fields, updated_at: new Date().toISOString() })
      .eq('id', existing.id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return withResolvedMedia(mapRegistration(updated));
  }

  if (actor && actor.role === 'BDM') {
    fields.registered_by_role = 'BDM';
    fields.registered_by_bdm_id = actor.bdmId;
    // A BDM confirms the student's mobile in person as part of collecting
    // their details — there's no OTP step to flip this, so record it as
    // verified the same way the post-OTP bootstrap() path below does.
    if (fields.mobile) fields.mobile_verified = true;
  }

  // A colliding registration_id (sequence behind existing rows) is a system
  // issue, not a duplicate submission - retry with a freshly generated id
  // rather than rejecting the registration.
  const MAX_ID_ATTEMPTS = 5;
  let created = null;
  for (let attempt = 1; attempt <= MAX_ID_ATTEMPTS; attempt++) {
    const newId = await nextRegistrationId();
    const { data, error } = await supabase
      .from('registrations')
      .insert({ ...fields, registration_id: newId, amount: feeForSchoolType(fields.school_type) })
      .select('*')
      .single();
    if (!error) { created = data; break; }
    const column = uniqueViolationColumn(error);
    if (column === 'aadhaar_number') {
      throw new HttpError(409, 'A registration already exists for this Aadhaar number');
    }
    if (column === 'registration_id' && attempt < MAX_ID_ATTEMPTS) continue;
    throw new Error(error.message);
  }
  if (!created) throw new Error('Could not allocate a unique registration ID after multiple attempts');
  return withResolvedMedia(mapRegistration(created));
}

// Creates the account row right after signup OTP verification, so the
// student can log in immediately — before completing the full form.
// Idempotent: returns the existing registration if one exists.
async function bootstrap({ aadhaarNumber, mobile, fullName, dob }) {
  const aadhaar = assertValidAadhaar(aadhaarNumber);
  const existing = await findByAadhaar(aadhaar);
  if (existing) {
    const mapped = await withResolvedMedia(mapRegistration(existing));
    return {
      ...mapped,
      token: signToken({ role: 'student', registrationId: existing.registration_id, aadhaar }),
    };
  }

  await assertRegistrationOpen();

  const fields = { aadhaar_number: aadhaar, mobile_verified: true };
  if (mobile) fields.mobile = assertMobile(mobile);
  if (fullName) {
    try { fields.full_name = assertName(fullName, 'Full name'); } catch { /* optional here */ }
  }
  const dobIso = normalizeDob(dob);
  if (dobIso) {
    try { fields.dob = assertDob(dobIso); } catch { /* optional here; the form enforces it */ }
  }

  const MAX_ID_ATTEMPTS = 5;
  let created = null;
  for (let attempt = 1; attempt <= MAX_ID_ATTEMPTS; attempt++) {
    const newId = await nextRegistrationId();
    const { data, error } = await supabase
      .from('registrations')
      .insert({ ...fields, registration_id: newId })
      .select('*')
      .single();
    if (!error) { created = data; break; }
    const column = uniqueViolationColumn(error);
    if (column === 'aadhaar_number') {
      // A concurrent bootstrap/registration for the same Aadhaar beat us to
      // it - bootstrap is meant to be idempotent, so hand back that row
      // (and a fresh token) instead of erroring.
      const row = await findByAadhaar(aadhaar);
      if (row) {
        const mapped = await withResolvedMedia(mapRegistration(row));
        return {
          ...mapped,
          token: signToken({ role: 'student', registrationId: row.registration_id, aadhaar }),
        };
      }
      throw new HttpError(409, 'A registration already exists for this Aadhaar number');
    }
    if (column === 'registration_id' && attempt < MAX_ID_ATTEMPTS) continue;
    throw new Error(error.message);
  }
  if (!created) throw new Error('Could not allocate a unique registration ID after multiple attempts');
  const mapped = await withResolvedMedia(mapRegistration(created));
  return {
    ...mapped,
    token: signToken({ role: 'student', registrationId: created.registration_id, aadhaar }),
  };
}

// `mobile` proves the caller actually owns this registration — it comes
// from their own session (set at signup/login OTP verification), not from
// a guess. Without a matching mobile this returns just enough to power the
// "you're already registered as X, please log in" UX during fresh signup —
// not the full record (Aadhaar number, DOB, address, document URLs) that
// used to be handed to anyone who supplied any 12-digit Aadhaar number.
async function checkByAadhaar(aadhaarNumber, mobile = '') {
  const aadhaar = digitsOnly(aadhaarNumber, 12);
  if (!isValidAadhaar(aadhaar)) throw new HttpError(400, 'Invalid Aadhaar number');
  const row = await findByAadhaar(aadhaar);
  if (!row) throw new HttpError(404, 'No registration found for this Aadhaar number');

  const suppliedMobile = digitsOnly(mobile, 10);
  const owns = Boolean(suppliedMobile) && Boolean(row.mobile) && suppliedMobile === row.mobile;
  if (!owns) {
    return {
      registrationId: row.registration_id,
      fullName: row.full_name,
      paymentStatus: row.payment_status,
      stepCompletedBasic: row.step_completed_basic,
      stepCompletedDocuments: row.step_completed_documents,
      stepCompletedPayment: row.step_completed_payment,
    };
  }
  return withResolvedMedia(mapRegistration(row));
}

async function getByRegistrationId(registrationId, mobile) {
  const row = await findByRegistrationId(registrationId);
  if (!row) throw new HttpError(404, 'Registration not found');
  // Registration IDs are sequential and easy to enumerate - require the
  // caller to also know the mobile number on file before handing back
  // Aadhaar number, DOB, address and document URLs.
  const suppliedMobile = digitsOnly(mobile, 10);
  if (!suppliedMobile || !row.mobile || suppliedMobile !== row.mobile) {
    throw new HttpError(403, 'Mobile number does not match this registration');
  }
  return withResolvedMedia(mapRegistration(row));
}

module.exports = {
  findByRegistrationId,
  findByAadhaar,
  bootstrap,
  saveStep,
  checkByAadhaar,
  getByRegistrationId,
  withResolvedMedia,
};
