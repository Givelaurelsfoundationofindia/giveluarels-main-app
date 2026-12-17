const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { ok, fail } = require('../utils/respond');
const { signToken, requireBdm } = require('../middleware/auth');
const bdmSvc = require('../services/bdmService');
const registrationSvc = require('../services/registrationService');
const paymentSvc = require('../services/paymentService');
const { mapRegistration } = require('../utils/normalize');

// Same rationale as admin's login limiter (admin.routes.js) — a BDM login
// guards access to registering students and (for some BDMs) taking cash, so
// it gets its own tight, separately-budgeted limiter rather than sharing
// the general /api/bdm rate limit.
const bdmLoginLimiter = rateLimit({
  standardHeaders: true,
  legacyHeaders: false,
  validate: { trustProxy: false },
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { success: false, message: 'Too many login attempts. Please try again later.', data: null },
});

// POST /api/bdm/login  { email, password }
router.post('/login', bdmLoginLimiter, async (req, res, next) => {
  try {
    const bdm = await bdmSvc.authenticate(req.body.email, req.body.password);
    const token = signToken({ role: 'bdm', bdmId: bdm.id, email: bdm.email });
    return ok(res, {
      token,
      bdmId: bdm.id,
      bdmCode: bdm.bdm_code,
      fullName: bdm.full_name,
      email: bdm.email,
      cashPaymentEnabled: bdm.cash_payment_enabled,
    }, 'Welcome back');
  } catch (e) { next(e); }
});

// Everything below requires a valid BDM JWT. requireBdm only checks the
// token shape; every handler that touches sensitive state (cash permission,
// account status) re-reads it fresh from the `bdms` table via bdmService,
// so disabling a BDM or revoking cash permission takes effect immediately
// instead of waiting for their token to expire.
router.use(requireBdm);

// GET /api/bdm/me
router.get('/me', async (req, res, next) => {
  try {
    const bdm = await bdmSvc.requireActiveBdm(req.user.bdmId);
    return ok(res, bdmSvc.mapBdm(bdm));
  } catch (e) { next(e); }
});

// GET /api/bdm/dashboard
router.get('/dashboard', async (req, res, next) => {
  try {
    const data = await bdmSvc.dashboardSummary(req.user.bdmId);
    return ok(res, data);
  } catch (e) { next(e); }
});

// GET /api/bdm/registrations?search=&paymentMethod=&paymentStatus=&page=&pageSize=
// Scoped to this BDM only — there is no way to pass another BDM's id in
// here, the id always comes from the authenticated token (req.user.bdmId).
router.get('/registrations', async (req, res, next) => {
  try {
    const data = await bdmSvc.listOwnRegistrations(req.user.bdmId, req.query);
    return ok(res, data);
  } catch (e) { next(e); }
});

// GET /api/bdm/registrations/pending
// Registered BEFORE /registrations/:registrationId so the literal path
// "pending" is matched here instead of being swallowed as a :registrationId
// value.
router.get('/registrations/pending', async (req, res, next) => {
  try {
    const rows = await bdmSvc.listPendingRegistrations(req.user.bdmId);
    return ok(res, rows);
  } catch (e) { next(e); }
});

// GET /api/bdm/registrations/:registrationId
router.get('/registrations/:registrationId', async (req, res, next) => {
  try {
    const reg = await registrationSvc.findByRegistrationId(req.params.registrationId);
    await bdmSvc.assertOwnsRegistration(req.user.bdmId, reg);
    return ok(res, await registrationSvc.withResolvedMedia(mapRegistration(reg)));
  } catch (e) { next(e); }
});

// POST /api/bdm/register-student/save-step  { registrationId, step, data }
// Same field set / same validation as the public /registration/save-step —
// see registrationService.saveStep — just with no OTP requirement and no
// ownerMobile ownership proof (the BDM's own JWT is the proof of who's
// allowed to do this). `actor` is stamped server-side, never from the body.
router.post('/register-student/save-step', async (req, res, next) => {
  try {
    await bdmSvc.requireActiveBdm(req.user.bdmId);
    const data = await registrationSvc.saveStep({
      registrationId: req.body.registrationId,
      step: req.body.step,
      data: req.body.data,
      actor: { role: 'BDM', bdmId: req.user.bdmId },
    });
    return ok(res, data, 'Saved');
  } catch (e) { next(e); }
});

// POST /api/bdm/register-student/online-payment  { registrationId }
// Hands off to the EXISTING Easebuzz order-creation flow unchanged — same
// gateway, same hash, same settlePayment() on return. The only BDM-specific
// part is the ownership check before we touch payment/create-order at all.
router.post('/register-student/online-payment', async (req, res, next) => {
  try {
    await bdmSvc.requireActiveBdm(req.user.bdmId);
    const registrationId = req.body.registrationId;
    const registration = await registrationSvc.findByRegistrationId(registrationId);
    await bdmSvc.assertOwnsRegistration(req.user.bdmId, registration);

    const order = await paymentSvc.createOrder({
      registrationId,
      email: registration.email,
      mobile: registration.mobile,
      studentName: registration.full_name,
      // The registration already belongs to this BDM (checked above) — its
      // own mobile-on-file satisfies createOrder()'s ownership check without
      // requiring the BDM to somehow prove they own the student's phone.
      ownerMobile: registration.mobile,
      origin: `${req.protocol}://${req.get('host')}`,
    });
    return ok(res, order, 'Order created');
  } catch (e) { next(e); }
});

// POST /api/bdm/register-student/cash-payment  { registrationId, confirmed }
// `confirmed` must be explicitly true — the frontend shows "Confirm that
// you have collected the examination fee in cash from the student" and this
// is the server-side proof that checkbox was actually ticked, not just
// hidden/skipped in a modified request.
router.post('/register-student/cash-payment', async (req, res, next) => {
  try {
    const bdm = await bdmSvc.requireActiveBdm(req.user.bdmId);
    // The single most important server-side check in the whole feature:
    // cash permission is read fresh from the database right here, never
    // trusted from the token, the request body, or anything the frontend
    // decided to show/hide.
    if (!bdm.cash_payment_enabled) {
      return fail(res, 'You do not have permission to accept cash payments. Contact the administrator.', 403);
    }
    if (req.body.confirmed !== true) {
      return fail(res, 'Please confirm that you have collected the examination fee in cash', 400);
    }
    const { payment, registration } = await paymentSvc.createCashPayment({
      registrationId: req.body.registrationId,
      bdmId: req.user.bdmId,
    });
    return ok(res, {
      payment: paymentSvc.mapPayment(payment, registration),
      registration: await registrationSvc.withResolvedMedia(mapRegistration(registration)),
    }, 'Cash registration completed');
  } catch (e) { next(e); }
});

// POST /api/bdm/register-student/orphan-complete  { registrationId }
// Orphan Student registrations skip payment entirely (requirement #4) — no
// `confirmed` flag to check like cash-payment above, because there's no fee
// being collected to confirm. createFreeOrphanPayment() re-verifies
// school_type === 'Orphan Student' and the orphan certificate upload itself
// before settling, so this can't be used to free-complete any other
// registration even if called directly.
router.post('/register-student/orphan-complete', async (req, res, next) => {
  try {
    await bdmSvc.requireActiveBdm(req.user.bdmId);
    const { payment, registration } = await paymentSvc.createFreeOrphanPayment({
      registrationId: req.body.registrationId,
      bdmId: req.user.bdmId,
    });
    return ok(res, {
      payment: paymentSvc.mapPayment(payment, registration),
      registration: await registrationSvc.withResolvedMedia(mapRegistration(registration)),
    }, 'Registration completed — exam fee waived for Orphan Student');
  } catch (e) { next(e); }
});

module.exports = router;
