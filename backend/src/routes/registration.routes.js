const router = require('express').Router();
const { ok } = require('../utils/respond');
const svc = require('../services/registrationService');

// POST /api/registration/bootstrap  { aadhaarNumber, mobile, fullName, dob }
// Called right after signup OTP verification — creates the account so the
// student can log in immediately. Idempotent.
router.post('/bootstrap', async (req, res, next) => {
  try {
    const data = await svc.bootstrap({
      aadhaarNumber: req.body.aadhaarNumber,
      mobile: req.body.mobile,
      fullName: req.body.fullName,
      dob: req.body.dob || req.body.dateOfBirth,
    });
    return ok(res, data, 'Account ready');
  } catch (e) { next(e); }
});

// POST /api/registration/check-by-aadhaar  { aadhaarNumber, mobile }
// "Not registered" is a normal state — respond 200 with data:null so the
// browser console stays clean of expected 404s. When `mobile` doesn't match
// the record on file, svc.checkByAadhaar returns a minimal "already
// registered as X" shape instead of the full record - see its comment.
router.post('/check-by-aadhaar', async (req, res, next) => {
  try {
    const data = await svc.checkByAadhaar(req.body.aadhaarNumber, req.body.mobile);
    return ok(res, data, 'Registration found');
  } catch (e) {
    if (e.status === 404) return ok(res, null, 'No registration found for this Aadhaar number');
    next(e);
  }
});

// POST /api/registration/save-step  { registrationId, step, data, ownerMobile }
// ownerMobile is the caller's own verified mobile (from their session, set
// at signup/login) — required to edit a registration that already has a
// mobile on file, so a guessed registrationId alone can't be used to
// overwrite someone else's record.
router.post('/save-step', async (req, res, next) => {
  try {
    const data = await svc.saveStep({
      registrationId: req.body.registrationId,
      step: req.body.step,
      data: req.body.data,
      ownerMobile: req.body.ownerMobile,
    });
    return ok(res, data, 'Progress saved');
  } catch (e) { next(e); }
});

// GET /api/registration/:registrationId?mobile=...
// Registration IDs are sequential and guessable - the mobile number on file
// is required to prove the caller actually owns this record before Aadhaar
// number, DOB, address and document URLs are handed back.
router.get('/:registrationId', async (req, res, next) => {
  try {
    const data = await svc.getByRegistrationId(req.params.registrationId, req.query.mobile);
    return ok(res, data);
  } catch (e) { next(e); }
});

module.exports = router;
