const router = require('express').Router();
const { ok, fail } = require('../utils/respond');
const { createOtp, verifyOtp } = require('../services/otpService');
const { findByAadhaar } = require('../services/registrationService');
const { digitsOnly, maskMobile } = require('../utils/normalize');
const { assertValidAadhaar } = require('../utils/validate');

// Aadhaar eKYC endpoints. A real eKYC provider (Surepass/Sandbox/Cashfree)
// can be plugged in here later; until then this verifies via the student's
// own mobile number OTP, which keeps the flow functional.

// POST /api/aadhaar/send-otp  { aadhaarNumber, mobile? }
router.post('/send-otp', async (req, res, next) => {
  try {
    const aadhaar = assertValidAadhaar(req.body.aadhaarNumber);

    const existing = await findByAadhaar(aadhaar);
    if (existing && existing.payment_status === 'SUCCESS') {
      return res.status(409).json({
        success: false,
        message: 'This Aadhaar number is already registered',
        code: 'ALREADY_REGISTERED',
        data: null,
      });
    }

    const mobile = digitsOnly(req.body.mobile, 10) || (existing && existing.mobile);
    if (!mobile) return fail(res, 'Mobile number is required for verification', 400);

    const { requestId, expiresIn, devOtp } = await createOtp({ mobile, aadhaarNumber: aadhaar, purpose: 'aadhaar' });
    const message = devOtp ? `OTP sent (DEV mode — use ${devOtp} or 000000)` : `OTP sent to ${maskMobile(mobile)}`;
    return ok(res, { referenceId: requestId, requestId, maskedMobile: maskMobile(mobile), expiresIn }, message);
  } catch (e) { next(e); }
});

// POST /api/aadhaar/verify-otp  { aadhaarNumber, otp, requestId? }
router.post('/verify-otp', async (req, res, next) => {
  try {
    const requestId = req.body.requestId || req.body.referenceId;
    const { aadhaarNumber } = await verifyOtp({ requestId, otp: req.body.otp });
    return ok(res, { aadhaarNumber, verified: true }, 'Aadhaar verified');
  } catch (e) { next(e); }
});

// POST /api/aadhaar/resend-otp  { aadhaarNumber, mobile? }
router.post('/resend-otp', async (req, res, next) => {
  try {
    const aadhaar = digitsOnly(req.body.aadhaarNumber, 12);
    const existing = await findByAadhaar(aadhaar);
    const mobile = digitsOnly(req.body.mobile, 10) || (existing && existing.mobile);
    if (!mobile) return fail(res, 'Mobile number is required', 400);
    const { requestId, expiresIn, devOtp } = await createOtp({ mobile, aadhaarNumber: aadhaar, purpose: 'aadhaar' });
    const message = devOtp ? `OTP resent (DEV mode — use ${devOtp} or 000000)` : 'OTP resent';
    return ok(res, { referenceId: requestId, requestId, expiresIn }, message);
  } catch (e) { next(e); }
});

module.exports = router;
