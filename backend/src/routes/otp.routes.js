const router = require('express').Router();
const { ok, fail } = require('../utils/respond');
const { createOtp, verifyOtp, resendOtp } = require('../services/otpService');
const { maskMobile } = require('../utils/normalize');
const { assertMobile, assertValidAadhaar } = require('../utils/validate');

// POST /api/otp/send  { mobile, aadhaarNumber }
// NOTE: the frontend expects `data` to be the requestId STRING itself.
router.post('/send', async (req, res, next) => {
  try {
    const mobile = assertMobile(req.body.mobile);
    // Reject fake Aadhaar numbers before an OTP is ever sent
    const aadhaar = req.body.aadhaarNumber ? assertValidAadhaar(req.body.aadhaarNumber) : null;
    const { requestId, devOtp } = await createOtp({ mobile, aadhaarNumber: aadhaar, purpose: 'signup' });
    const message = devOtp
      ? `OTP sent (DEV mode — check backend console, or use 000000)`
      : `OTP sent to ${maskMobile(mobile)}`;
    return ok(res, requestId, message);
  } catch (e) { next(e); }
});

// POST /api/otp/verify  { requestId | key, otp, aadhaarNumber }
router.post('/verify', async (req, res, next) => {
  try {
    const requestId = req.body.requestId || req.body.key;
    await verifyOtp({ requestId, otp: req.body.otp });
    return ok(res, null, 'Mobile number verified');
  } catch (e) { next(e); }
});

// POST /api/otp/resend  { requestId | key }
router.post('/resend', async (req, res, next) => {
  try {
    const requestId = req.body.requestId || req.body.key;
    const { requestId: newId, devOtp } = await resendOtp(requestId);
    const message = devOtp ? 'OTP resent (DEV mode — check backend console, or use 000000)' : 'OTP resent';
    return ok(res, newId, message);
  } catch (e) { next(e); }
});

module.exports = router;
