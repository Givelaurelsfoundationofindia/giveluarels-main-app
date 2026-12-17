const router = require('express').Router();
const { ok, fail } = require('../utils/respond');
const { findByRegistrationId, withResolvedMedia } = require('../services/registrationService');
const { mapRegistration, normalizeDob, digitsOnly } = require('../utils/normalize');

// POST /api/hallticket/verify  { registrationId, mobile, dob(YYYY-MM-DD) }
router.post('/verify', async (req, res, next) => {
  try {
    const registrationId = String(req.body.registrationId || '').trim().toUpperCase();
    const mobile = digitsOnly(req.body.mobile, 10);
    const dob = normalizeDob(req.body.dob);
    if (!registrationId || !mobile || !dob) {
      return fail(res, 'Registration ID, mobile number and date of birth are required', 400);
    }

    const reg = await findByRegistrationId(registrationId);
    if (!reg) return fail(res, 'No registration found with this Registration ID', 404);
    if (reg.mobile !== mobile) return fail(res, 'Mobile number does not match our records', 401);
    if (reg.dob !== dob) return fail(res, 'Date of birth does not match our records', 401);
    if (reg.payment_status !== 'SUCCESS') {
      return fail(res, 'Hall ticket is available only after successful payment', 403);
    }

    return ok(res, await withResolvedMedia(mapRegistration(reg)), 'Verified');
  } catch (e) { next(e); }
});

module.exports = router;
