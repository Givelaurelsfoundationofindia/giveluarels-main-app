const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { supabase } = require('../config/supabase');
const { ok, fail } = require('../utils/respond');
const { signToken } = require('../middleware/auth');
const { findByAadhaar } = require('../services/registrationService');
const { createOtp, verifyOtp, resendOtp } = require('../services/otpService');
const { digitsOnly, isValidAadhaar, isValidMobile, maskMobile, normalizeDob } = require('../utils/normalize');

// POST /api/auth/login  { aadhaarNumber, password }
router.post('/login', async (req, res, next) => {
  try {
    const aadhaar = digitsOnly(req.body.aadhaarNumber, 12);
    const { password } = req.body;
    if (!isValidAadhaar(aadhaar) || !password) {
      return fail(res, 'Aadhaar number and password are required', 400);
    }
    const reg = await findByAadhaar(aadhaar);
    if (!reg) {
      return fail(res, 'No registration found for this Aadhaar number. Please sign up and complete the registration form first.', 404);
    }

    // Password rules: a custom password (set via Forgot Password) OR the
    // student's Date of Birth — the signup page tells students their DOB is
    // their password. Accepts DD/MM/YYYY, DD-MM-YYYY or YYYY-MM-DD.
    let authed = false;
    if (reg.password_hash) {
      authed = await bcrypt.compare(String(password), reg.password_hash);
    }
    if (!authed && reg.dob) {
      const dobFromPassword = normalizeDob(String(password).trim().replace(/-/g, '/'))
        || normalizeDob(String(password).trim());
      authed = Boolean(dobFromPassword) && dobFromPassword === reg.dob;
    }
    if (!authed) {
      return fail(res, 'Incorrect password. Use your Date of Birth (DD/MM/YYYY) or reset your password via "Forgot Password".', 401);
    }

    const token = signToken({ role: 'student', registrationId: reg.registration_id, aadhaar });
    return ok(res, {
      token,
      fullName: reg.full_name,
      hallTicketNumber: reg.hall_ticket_number,
      classLevel: reg.student_class,
      studentClass: reg.student_class,
      email: reg.email,
      mobile: reg.mobile,
      schoolName: reg.school_name,
      schoolType: reg.school_type,
      medium: reg.medium,
      dob: reg.dob,
      gender: reg.gender,
      fatherName: reg.father_name,
      registrationId: reg.registration_id,
      paymentStatus: reg.payment_status || 'PENDING',
      stepCompletedPayment: reg.step_completed_payment || false,
    }, 'Login successful');
  } catch (e) { next(e); }
});

// POST /api/auth/forgot-password/send-otp  { aadhaarNumber, mobile }
router.post('/forgot-password/send-otp', async (req, res, next) => {
  try {
    const aadhaar = digitsOnly(req.body.aadhaarNumber, 12);
    const mobile = digitsOnly(req.body.mobile, 10);
    if (!isValidAadhaar(aadhaar) || !isValidMobile(mobile)) {
      return fail(res, 'Valid Aadhaar and mobile number are required', 400);
    }
    const reg = await findByAadhaar(aadhaar);
    if (!reg) return fail(res, 'No account found for this Aadhaar number', 404);
    if (reg.mobile && reg.mobile !== mobile) {
      return fail(res, 'Mobile number does not match this account', 400);
    }
    const { requestId, devOtp } = await createOtp({ mobile, aadhaarNumber: aadhaar, purpose: 'forgot-password' });
    const message = devOtp ? `OTP sent (DEV mode — use ${devOtp} or 000000)` : `OTP sent to ${maskMobile(mobile)}`;
    return ok(res, { requestId, referenceId: requestId }, message);
  } catch (e) { next(e); }
});

// POST /api/auth/forgot-password/resend-otp  { aadhaarNumber, mobile }
router.post('/forgot-password/resend-otp', async (req, res, next) => {
  try {
    const aadhaar = digitsOnly(req.body.aadhaarNumber, 12);
    const mobile = digitsOnly(req.body.mobile, 10);
    const { requestId, devOtp } = await createOtp({ mobile, aadhaarNumber: aadhaar, purpose: 'forgot-password' });
    const message = devOtp ? `OTP resent (DEV mode — use ${devOtp} or 000000)` : `OTP resent to ${maskMobile(mobile)}`;
    return ok(res, { requestId, referenceId: requestId }, message);
  } catch (e) { next(e); }
});

// POST /api/auth/forgot-password/verify-otp  { aadhaarNumber, otp, requestId }
router.post('/forgot-password/verify-otp', async (req, res, next) => {
  try {
    await verifyOtp({ requestId: req.body.requestId, otp: req.body.otp });
    return ok(res, null, 'OTP verified');
  } catch (e) { next(e); }
});

// POST /api/auth/forgot-password/reset  { aadhaarNumber, otp, newPassword, requestId }
router.post('/forgot-password/reset', async (req, res, next) => {
  try {
    const aadhaar = digitsOnly(req.body.aadhaarNumber, 12);
    const { newPassword, requestId, otp } = req.body;
    if (!newPassword || String(newPassword).length < 6) {
      return fail(res, 'Password must be at least 6 characters', 400);
    }
    await verifyOtp({ requestId, otp }); // idempotent for already-verified requests
    const reg = await findByAadhaar(aadhaar);
    if (!reg) return fail(res, 'No account found for this Aadhaar number', 404);
    const hash = await bcrypt.hash(String(newPassword), 10);
    const { error } = await supabase
      .from('registrations')
      .update({ password_hash: hash, updated_at: new Date().toISOString() })
      .eq('id', reg.id);
    if (error) throw new Error(error.message);
    return ok(res, null, 'Password reset successful. You can log in now.');
  } catch (e) { next(e); }
});

module.exports = router;
