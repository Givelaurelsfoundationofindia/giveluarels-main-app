const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = rateLimit;
const env = require('./config/env');
const { attachUser } = require('./middleware/auth');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const { ok } = require('./utils/respond');
const { studentOrIpKey } = require('./utils/rateLimitKeys');

const app = express();

app.use(
  cors({
    origin: [
      env.frontendUrl,
      'https://givelaurelsfoundation.com',
      'https://www.givelaurelsfoundation.com',
      ...env.corsOrigins,
    ],
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true })); // Easebuzz return is a form POST
app.use(morgan('dev'));

// Baseline security headers. No new dependency (helmet) — this API is almost
// entirely JSON, so the header set that matters is small: stop MIME-sniffing,
// never let the API be framed, don't leak the referrer, and force HTTPS.
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  // The only HTML this API serves (the mock payment checkout page) has no
  // <script> tags at all - block scripts outright as defense in depth.
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'");
  next();
});

app.use(attachUser);

// Rate limits (per IP). Tuned to the sensitivity of what each group of
// routes exposes, not just "is it authenticated" - several of these
// endpoints hand back a child's Aadhaar number, DOB, address and document
// URLs to whoever asks, so the rate limit is the only thing standing
// between a curious visitor and a scriptable bulk scrape.
const limiterConfig = { standardHeaders: true, legacyHeaders: false, validate: { trustProxy: false } };
// Authenticated BDMs share their office/venue Wi-Fi (and therefore one
// public IP) with other BDMs and the public self-registration flow. Keying
// on raw IP means several BDMs registering students back-to-back drain one
// shared bucket and false-429 each other well before any of them is
// individually doing anything abusive. Bucket a BDM's own traffic by their
// bdmId instead (req.user is populated by attachUser, which runs before any
// rate limiter) so each BDM gets their own budget; anything without a valid
// BDM token (nothing has hit requireBdm yet at this point) still falls back
// to the IP bucket, so unauthenticated traffic is exactly as limited as
// before.
const bdmOrIpKey = (req) => (req.user?.role === 'bdm' && req.user.bdmId ? `bdm:${req.user.bdmId}` : ipKeyGenerator(req.ip));
const otpLimiter = rateLimit({
  ...limiterConfig,
  windowMs: 10 * 60 * 1000,
  limit: 10,
  message: { success: false, message: 'Too many OTP requests. Please try again in a few minutes.', data: null },
});
const authLimiter = rateLimit({
  ...limiterConfig,
  windowMs: 10 * 60 * 1000,
  limit: 30,
  message: { success: false, message: 'Too many attempts. Please try again in a few minutes.', data: null },
});
const contactLimiter = rateLimit({
  ...limiterConfig,
  windowMs: 60 * 60 * 1000,
  limit: 20,
  message: { success: false, message: 'Too many messages. Please try again later.', data: null },
});
// DOB-only / DOB+mobile "login" endpoints (student, hall ticket) - DOB has a
// tiny keyspace for a school-age applicant, so this has to be tight.
const credentialGuessLimiter = rateLimit({
  ...limiterConfig,
  windowMs: 15 * 60 * 1000,
  limit: 8,
  message: { success: false, message: 'Too many attempts. Please try again later.', data: null },
});
// Registration/payment lookups - these now require the mobile-on-file to
// match (see registrationService/paymentService ownerMobile checks), so the
// enumeration risk this limiter originally guarded against is already
// closed at the ownership layer. This is defense-in-depth, sized to
// actually fit real usage: the dashboard alone polls
// /payment/registration/:id every 15s (~40 req/10min from idle polling by
// itself), plus tab-switch refetches and the registration form's own
// save-step/check-by-aadhaar/create-order calls. Separate instances -
// sharing one limiter across both routers means they'd drain the same
// budget and a normal session would get falsely 429'd (as happened).
const registrationLimiter = rateLimit({
  ...limiterConfig,
  windowMs: 10 * 60 * 1000,
  limit: 150,
  keyGenerator: studentOrIpKey,
  message: { success: false, message: 'Too many requests. Please try again in a few minutes.', data: null },
});
// Authenticated students periodically refresh their dashboard (including
// Hall Ticket release status). Keep those reads separate from public
// registration traffic and key authenticated requests per student, so a
// shared NAT or registration burst cannot block a student's own ticket.
const studentLimiter = rateLimit({
  ...limiterConfig,
  windowMs: 10 * 60 * 1000,
  limit: 120,
  keyGenerator: studentOrIpKey,
  message: { success: false, message: 'Too many requests. Please try again in a few minutes.', data: null },
});
// Easebuzz calls /easebuzz-return by redirecting the payer's own browser
// (not server-to-server), and the follow-up update-status/details/
// trigger-sms calls the frontend makes afterwards carry no BDM auth header
// either (they go through the public axios instance, shared with the
// student flow) - so this whole router can only be keyed by IP, same as
// before. What was wrong was the number: 150/10min was sized around one
// person's dashboard-polling baseline (see comment below), not a BDM (or
// several BDMs on one shared Wi-Fi) running the full return -> update-status
// -> details -> trigger-sms chain for every single student, back to back.
// Raised so that flow has real headroom; the two endpoints that actually
// hand back a child's PII (details/:txnid, registration/:id) get their own
// tighter limiter stacked on top in payment.routes.js, so that protection
// is unchanged.
const paymentLimiter = rateLimit({
  ...limiterConfig,
  windowMs: 10 * 60 * 1000,
  limit: 400,
  keyGenerator: studentOrIpKey,
  message: { success: false, message: 'Too many requests. Please try again in a few minutes.', data: null },
});
// A single BDM registering several students in a row makes multiple calls
// per registration (save-step x2, upload x2, payment), plus dashboard
// visits between students - keyed per-BDM (see bdmOrIpKey above) so one
// BDM's session can't be starved by a colleague on the same network, and
// sized for a full back-to-back registration session rather than casual
// browsing.
const bdmLimiter = rateLimit({
  ...limiterConfig,
  windowMs: 10 * 60 * 1000,
  limit: (req) => (req.user?.role === 'bdm' && req.user.bdmId ? 400 : 150),
  keyGenerator: bdmOrIpKey,
  message: { success: false, message: 'Too many requests. Please try again in a few minutes.', data: null },
});
// Same per-BDM-vs-IP split as bdmLimiter - a BDM registering many students
// uploads 2-3 files per student (photo + Aadhaar, + orphan certificate),
// which used to exhaust the public 20/15min budget after ~7-10 students.
// The public self-registration flow (one person, one student) keeps its
// original 20/15min IP-based budget unchanged.
const uploadLimiter = rateLimit({
  ...limiterConfig,
  windowMs: 15 * 60 * 1000,
  limit: (req) => (req.user?.role === 'bdm' && req.user.bdmId ? 300 : 20),
  keyGenerator: bdmOrIpKey,
  message: { success: false, message: 'Too many uploads. Please try again later.', data: null },
});

app.set('trust proxy', 1); // behind Vercel/proxy — real client IP from X-Forwarded-For

const api = express.Router();
api.get('/health', (_req, res) => ok(res, {
  status: 'up',
  gateway: env.easebuzz.configured ? 'easebuzz' : 'mock',
  sms: env.msg91.configured ? 'msg91' : 'mock',
  version: (process.env.VERCEL_GIT_COMMIT_SHA || 'local').slice(0, 7),
}));
api.use('/auth', authLimiter, require('./routes/auth.routes'));
api.use('/otp', otpLimiter, require('./routes/otp.routes'));
api.use('/aadhaar', otpLimiter, require('./routes/aadhaar.routes'));
api.use('/registration', registrationLimiter, require('./routes/registration.routes'));
api.use('/upload', uploadLimiter, require('./routes/upload.routes').router);
api.use('/payment', paymentLimiter, require('./routes/payment.routes'));
api.use('/hallticket', credentialGuessLimiter, require('./routes/hallticket.routes'));
api.use('/student', studentLimiter, require('./routes/student.routes'));
api.use('/contact', contactLimiter, require('./routes/contact.routes'));
api.use('/materials', require('./routes/materials.routes'));
api.use('/admin', require('./routes/admin.routes').router);
api.use('/bdm', bdmLimiter, require('./routes/bdm.routes'));

app.use('/api', api);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
