const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const env = require('../config/env');
const { ok, fail } = require('../utils/respond');
const svc = require('../services/paymentService');
const { digitsOnly } = require('../utils/normalize');
const { studentOrIpKey } = require('../utils/rateLimitKeys');

// Stacked on top of the router-wide paymentLimiter (see app.js) — that
// limiter was raised to give the mandatory per-registration return ->
// update-status -> details -> trigger-sms chain real headroom, which would
// otherwise have also loosened the budget on these two endpoints
// specifically. These are the ones that actually hand back a child's
// Aadhaar-linked details (amount, name, hall ticket, school) keyed off a
// guessable-format txnid/registrationId, so they keep the original tighter
// cap regardless of how generous the router-wide limiter is.
const paymentLookupLimiter = rateLimit({
  standardHeaders: true,
  legacyHeaders: false,
  validate: { trustProxy: false },
  windowMs: 10 * 60 * 1000,
  limit: 150,
  keyGenerator: studentOrIpKey,
  message: { success: false, message: 'Too many requests. Please try again in a few minutes.', data: null },
});

// The mock-checkout page reflects request-body fields straight into HTML -
// escape before interpolating so a crafted txnid/firstname/productinfo can't
// inject markup or script into a page served with no auth requirement.
function escapeHtml(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

// POST /api/payment/create-order
// { registrationId, amount, email, mobile, studentName } — amount is re-derived server-side.
router.post('/create-order', async (req, res, next) => {
  try {
    const order = await svc.createOrder({
      registrationId: req.body.registrationId,
      email: req.body.email,
      mobile: digitsOnly(req.body.mobile, 10),
      studentName: req.body.studentName,
      ownerMobile: digitsOnly(req.body.ownerMobile, 10),
      origin: `${req.protocol}://${req.get('host')}`,
    });
    return ok(res, order, 'Order created');
  } catch (e) { next(e); }
});

// ── Easebuzz return (surl/furl). Easebuzz form-POSTs here; we settle the
// payment and 302-redirect the browser to the frontend with query params. ──
const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '0.0.0.0']);

async function easebuzzReturn(req, res, next) {
  try {
    // On a real deployment, frontend and backend share one origin, so
    // redirecting back to the host the gateway called (vercel.app preview
    // or the custom domain) lands on the frontend correctly. In local dev
    // the backend is its own standalone Express server (e.g. :8080) and the
    // frontend is a separate CRA dev server (e.g. :3001) - req.get('host')
    // there is the BACKEND's own port, which has no /payment-response route
    // and 404s. Use env.frontendUrl instead whenever we're on localhost.
    const frontendUrl = LOCAL_HOSTNAMES.has(req.hostname)
      ? env.frontendUrl
      : `${req.protocol}://${req.get('host')}`;
    const p = { ...req.query, ...req.body };
    const txnid = p.txnid;
    if (!txnid) return res.redirect(`${frontendUrl}/payment-failure?error=missing_txnid`);

    // Set only on transactions started via the /easebuzz-checkout bridge
    // below (the native app's checkout entry point) - round-tripped
    // unchanged through Easebuzz, so it survives here regardless of
    // success/failure. The website never sets it, so this never fires for
    // website-originated payments.
    const isAppPayment = p.udf2 === 'app';

    if (!svc.isTrustedReturn(p)) {
      console.error('⚠️ Easebuzz response hash mismatch for', txnid);
      const settled = await svc.settlePayment({ txnid, status: 'failed', raw: p }).catch(() => null);
      if (isAppPayment) return renderAppReturn(res, { success: false, amount: settled?.payment?.amount });
      const role = (settled && settled.registration && settled.registration.registered_by_role) || 'STUDENT';
      return res.redirect(`${frontendUrl}/payment-failure?txnid=${encodeURIComponent(txnid)}&error=hash_mismatch&registeredByRole=${encodeURIComponent(role)}`);
    }

    const { payment, registration } = await svc.settlePayment({
      txnid,
      status: p.status,
      easepayId: p.easepayid || p.easepay_id || '',
      raw: p,
    });

    if (isAppPayment) {
      return renderAppReturn(res, {
        success: payment.status === 'SUCCESS',
        amount: payment.amount,
        hallTicketNumber: registration && registration.hall_ticket_number,
      });
    }

    const qs = new URLSearchParams({
      txnid,
      status: payment.status,
      easepayid: payment.easepay_id || '',
      udf1: payment.registration_id || '',
      registrationId: payment.registration_id || '',
      amount: String(payment.amount),
      studentName: payment.student_name || '',
      hallTicketNumber: (registration && registration.hall_ticket_number) || '',
      schoolName: (registration && registration.school_name) || '',
      class: (registration && registration.student_class) || '',
      // Who registered this student ('BDM' or 'STUDENT') — carried through
      // to /payment-response so the frontend can route back to the correct
      // portal without guessing from browser-storage state.
      registeredByRole: (registration && registration.registered_by_role) || 'STUDENT',
    });
    return res.redirect(`${frontendUrl}/payment-response?${qs.toString()}`);
  } catch (e) { next(e); }
}
router.post('/easebuzz-return', easebuzzReturn);
router.get('/easebuzz-return', easebuzzReturn);

// ── Hand back to the native app ────────────────────────────────────────────
// The app's payment scheme is registered as `givelaurels://` (see
// mobile-app/app.json); this route (only ever hit for transactions that
// came through the /easebuzz-checkout bridge below, i.e. from the app) is
// what the user lands on in Chrome after Easebuzz settles. It links back
// into the same registration/payment screen the app already has, which
// re-fetches payment status from the backend on load - so "return to the
// app" and "verify status through the backend" are the same round trip.
// A tappable link, not an auto-redirect: Chrome doesn't reliably auto-follow
// a 3xx to a non-http(s) scheme, and a same-origin CSP (script-src 'none',
// see app.js) would block a JS-driven one anyway.
const APP_DEEP_LINK = 'givelaurels://registration/payment';

function renderAppReturn(res, { success, amount, hallTicketNumber }) {
  const heading = success ? '✅ Payment Successful' : '❌ Payment Not Completed';
  const detail = success
    ? `Your ₹${escapeHtml(amount)} payment went through${hallTicketNumber ? ` — Hall Ticket: ${escapeHtml(hallTicketNumber)}` : ''}.`
    : 'Your payment did not go through. You can try again from the app.';
  res.send(`<!doctype html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><title>${heading}</title></head><body>
  <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:420px;margin:60px auto;text-align:center;padding:0 20px;">
    <h2 style="color:${success ? '#166534' : '#c62828'};margin-bottom:8px;">${heading}</h2>
    <p style="color:#555;margin-bottom:28px;">${detail}</p>
    <a href="${APP_DEEP_LINK}" style="display:block;width:100%;box-sizing:border-box;padding:16px;border-radius:10px;font-size:16px;font-weight:600;text-decoration:none;background:linear-gradient(135deg,#1a237e,#283593);color:#fff;">Return to App →</a>
    <p style="color:#999;font-size:13px;margin-top:16px;">If nothing happens, switch back to the Give Laurels app manually.</p>
  </div>
  </body></html>`);
}

// ── Checkout bridge page (for clients that can only GET a bare URL) ───────
// React Native's Linking.openURL — used by the native Android app — is a
// GET-only navigation; it can't POST the signed form Easebuzz's hosted
// checkout requires the way the website does client-side. This server-
// renders the exact same hidden form so a plain link works from anywhere.
// No auto-submit script: the app sends `Content-Security-Policy: script-src
// 'none'` on every response (see app.js), which would silently block an
// inline <script>, stranding the user on a blank page — a plain submit
// button needs no JS and can't be blocked that way.
router.get('/easebuzz-checkout/:txnid', async (req, res, next) => {
  try {
    const origin = `${req.protocol}://${req.get('host')}`;
    const data = await svc.getCheckoutFormData(req.params.txnid, origin);

    // Every txnid that reaches this route came from the app (the website
    // posts to Easebuzz directly, never through here) - re-opening an
    // already-settled one should still hand back to the app, not the website.
    if (data.alreadySettled) {
      return renderAppReturn(res, {
        success: data.payment.status === 'SUCCESS',
        amount: data.payment.amount,
        hallTicketNumber: null,
      });
    }

    res.send(`<!doctype html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><title>Continue to payment</title></head><body>
    <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:420px;margin:60px auto;text-align:center;padding:0 20px;">
      <h2 style="color:#1a237e;margin-bottom:8px;">Give Laurels Foundation</h2>
      <p style="color:#555;margin-bottom:28px;">Tap below to continue to the secure Easebuzz payment page for ₹${escapeHtml(data.amount)}.</p>
      <form method="POST" action="${escapeHtml(data.easebuzzUrl)}">
        <input type="hidden" name="key" value="${escapeHtml(data.key)}"/>
        <input type="hidden" name="txnid" value="${escapeHtml(data.txnid)}"/>
        <input type="hidden" name="amount" value="${escapeHtml(data.amount)}"/>
        <input type="hidden" name="productinfo" value="${escapeHtml(data.productInfo)}"/>
        <input type="hidden" name="firstname" value="${escapeHtml(data.firstName)}"/>
        <input type="hidden" name="email" value="${escapeHtml(data.email)}"/>
        <input type="hidden" name="phone" value="${escapeHtml(data.phone)}"/>
        <input type="hidden" name="surl" value="${escapeHtml(data.returnUrl)}"/>
        <input type="hidden" name="furl" value="${escapeHtml(data.returnUrl)}"/>
        <input type="hidden" name="udf1" value="${escapeHtml(data.udf1)}"/>
        <input type="hidden" name="udf2" value="${escapeHtml(data.udf2 || '')}"/>
        <input type="hidden" name="udf3" value=""/>
        <input type="hidden" name="udf4" value=""/>
        <input type="hidden" name="udf5" value=""/>
        <input type="hidden" name="hash" value="${escapeHtml(data.hash)}"/>
        <button type="submit" style="width:100%;padding:16px;border:0;border-radius:10px;font-size:16px;font-weight:600;cursor:pointer;background:linear-gradient(135deg,#1a237e,#283593);color:#fff;">Continue to Payment →</button>
      </form>
    </div>
    </body></html>`);
  } catch (e) { next(e); }
});

// ── Mock checkout page (active while EASEBUZZ keys are not configured) ────
router.post('/mock-checkout', (req, res) => {
  const txnid = escapeHtml(req.body.txnid);
  const amount = escapeHtml(req.body.amount);
  const firstname = escapeHtml(req.body.firstname);
  const productinfo = escapeHtml(req.body.productinfo);
  res.send(`<!doctype html><html><head><title>Mock Easebuzz Checkout</title>
  <style>
    body{font-family:'Segoe UI',Arial,sans-serif;background:#f0f2f5;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}
    .card{background:#fff;border-radius:16px;box-shadow:0 20px 40px rgba(0,0,0,.1);padding:40px;max-width:420px;width:100%;text-align:center}
    h2{color:#1a237e;margin:0 0 4px} .sub{color:#888;font-size:13px;margin-bottom:24px}
    .amt{font-size:36px;font-weight:700;color:#ff6f00;margin:16px 0}
    .row{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #eee;font-size:14px;color:#555}
    button{width:100%;padding:14px;border:0;border-radius:10px;font-size:16px;font-weight:600;cursor:pointer;margin-top:12px}
    .pay{background:linear-gradient(135deg,#1a237e,#283593);color:#fff}
    .failbtn{background:#fbe9e7;color:#c62828}
  </style></head><body><div class="card">
    <h2>🧪 Mock Payment Gateway</h2>
    <div class="sub">Easebuzz keys not configured — simulating checkout</div>
    <div class="row"><span>Transaction</span><span>${txnid}</span></div>
    <div class="row"><span>Name</span><span>${firstname}</span></div>
    <div class="row"><span>Product</span><span>${productinfo}</span></div>
    <div class="amt">₹${amount}</div>
    <form method="get" action="/api/payment/easebuzz-return">
      <input type="hidden" name="txnid" value="${txnid}"/>
      <input type="hidden" name="status" value="success"/>
      <input type="hidden" name="easepayid" value="MOCK${Date.now()}"/>
      <button class="pay" type="submit">✅ Simulate Successful Payment</button>
    </form>
    <form method="get" action="/api/payment/easebuzz-return">
      <input type="hidden" name="txnid" value="${txnid}"/>
      <input type="hidden" name="status" value="failure"/>
      <button class="failbtn" type="submit">❌ Simulate Failed Payment</button>
    </form>
  </div></body></html>`);
});

// POST /api/payment/update-status  { registrationId, txnid, paymentStatus, easepayId }
// Reconciliation endpoint called by the frontend after the redirect. It does
// NOT trust the client status — it re-reads what the return handler settled.
router.post('/update-status', async (req, res, next) => {
  try {
    const { txnid } = req.body;
    if (!txnid) return fail(res, 'txnid is required', 400);
    const payment = await svc.findPaymentByTxnid(txnid);
    if (!payment) return fail(res, 'Unknown transaction', 404);
    if (payment.status === 'SUCCESS') return ok(res, { paymentStatus: 'SUCCESS' }, 'Payment confirmed');
    if (payment.status === 'FAILED') return fail(res, 'Payment failed', 400);
    return ok(res, { paymentStatus: payment.status }, 'Payment is still processing');
  } catch (e) { next(e); }
});

// POST /api/payment/verify  { txnid, status, easepayId, hash }
router.post('/verify', async (req, res, next) => {
  try {
    const payment = await svc.findPaymentByTxnid(req.body.txnid);
    if (!payment) return fail(res, 'Unknown transaction', 404);
    if (payment.status === 'SUCCESS') return ok(res, { verified: true }, 'Payment verified');
    return fail(res, `Payment status is ${payment.status}`, 400);
  } catch (e) { next(e); }
});

// GET /api/payment/details/:txnid
router.get('/details/:txnid', paymentLookupLimiter, async (req, res, next) => {
  try {
    const data = await svc.getDetailsByTxnid(req.params.txnid);
    return ok(res, data);
  } catch (e) { next(e); }
});

// GET /api/payment/registration/:registrationId
// "No payment yet" is a normal state — 200 with data:null keeps the browser
// console free of expected 404s (the dashboard polls this).
router.get('/registration/:registrationId', paymentLookupLimiter, async (req, res, next) => {
  try {
    const data = await svc.getPaymentForRegistration(req.params.registrationId);
    return ok(res, data);
  } catch (e) {
    if (e.status === 404) return ok(res, null, 'No payment found for this registration');
    next(e);
  }
});

// POST /api/payment/trigger-sms/:registrationId
router.post('/trigger-sms/:registrationId', async (req, res, next) => {
  try {
    await svc.triggerConfirmationSms(req.params.registrationId);
    return ok(res, null, 'Confirmation SMS sent');
  } catch (e) { next(e); }
});

// POST /api/payment/failure-log  { txnid, error, timestamp } — fire and forget
router.post('/failure-log', async (req, res) => {
  svc.logFailure(req.body).catch((e) => console.error('failure-log:', e.message));
  return ok(res, null, 'Logged');
});

module.exports = router;
