const router = require('express').Router();
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const { createClient } = require('@supabase/supabase-js');
const { supabase, BUCKETS } = require('../config/supabase');
const env = require('../config/env');

// Admin login guards the dashboard for every child's Aadhaar number, photo
// and payment record - brute force it slowly, not the generic /admin rate.
const adminLoginLimiter = rateLimit({
  standardHeaders: true,
  legacyHeaders: false,
  validate: { trustProxy: false },
  windowMs: 15 * 60 * 1000,
  limit: 8,
  message: { success: false, message: 'Too many login attempts. Please try again later.', data: null },
});

// PostgREST's `.or()` filter string treats `,`, `.`, `(`, `)` as grammar -
// a raw search term used to let a caller redefine the filter instead of
// just searching within it. Strip anything that isn't a plausible search
// character before it reaches the query builder.
function sanitizeSearchTerm(raw) {
  return String(raw || '').replace(/[^a-zA-Z0-9 @._+-]/g, '').trim().slice(0, 100);
}

// Basic hygiene for the dedicated single-column filters below (district,
// school name, referral code, ...). Unlike sanitizeSearchTerm() these never
// touch .or()'s comma-separated filter grammar - each is passed as an
// .ilike() value on its own column, so there's no query-redefinition risk,
// just a sane length cap.
function capText(raw) {
  return String(raw || '').trim().slice(0, 100);
}

// Excel/Sheets treats a cell starting with =, +, -, or @ as a formula - a
// registrant-supplied field (school name, district, ...) exported straight
// into a CSV the admin later opens is a classic formula-injection vector.
function csvCell(v) {
  let s = String(v == null ? '' : v);
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

// Anon-key client used only to verify Supabase Auth email/password logins
const supabaseAuthClient = env.supabaseAnonKey
  ? createClient(env.supabaseUrl, env.supabaseAnonKey, { auth: { persistSession: false } })
  : null;
const { ok, fail } = require('../utils/respond');
const { signToken, requireAdmin } = require('../middleware/auth');
const { mapRegistration } = require('../utils/normalize');
const { withResolvedMedia } = require('../services/registrationService');
const { materialUpload } = require('../middleware/upload');
const { uploadToBucket } = require('./upload.routes');
const { nextHallTicketNumber, nextBdmCode } = require('../utils/ids');
const bdmSvc = require('../services/bdmService');

const HALL_TICKET_RELEASE_KEY = 'hall_ticket_release';

// ── Auth ──────────────────────────────────────────────────────────────────

// POST /api/admin/login { email, password }
// Accepts either: (1) an account in our `admins` table, or (2) a Supabase
// Auth user whose app_metadata.role === 'admin' (managed in the Supabase
// dashboard; grant with `node scripts/grant-admin.js <email>`).
router.post('/login', adminLoginLimiter, async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const { password } = req.body;
    if (!email || !password) return fail(res, 'Email and password are required', 400);

    // 0) Local seed admin match (allows instant login in dev or when DB is not yet connected)
    if (
      env.adminSeed.email &&
      env.adminSeed.password &&
      email === env.adminSeed.email.toLowerCase() &&
      String(password) === env.adminSeed.password
    ) {
      const token = signToken({ role: 'admin', adminId: 'seed-admin', email: env.adminSeed.email });
      return ok(res, { token, fullName: 'GLF Administrator', email: env.adminSeed.email }, 'Welcome back');
    }

    // 1) Local admins table
    try {
      const { data: admin, error } = await supabase.from('admins').select('*').eq('email', email).maybeSingle();
      if (!error && admin && (await bcrypt.compare(String(password), admin.password_hash))) {
        const token = signToken({ role: 'admin', adminId: admin.id, email: admin.email });
        return ok(res, { token, fullName: admin.full_name, email: admin.email }, 'Welcome back');
      }
    } catch (dbErr) {
      console.warn('[admin auth] DB check error:', dbErr.message);
    }

    // 2) Supabase Auth user with the admin role
    if (supabaseAuthClient) {
      try {
        const { data: authData, error: authErr } = await supabaseAuthClient.auth.signInWithPassword({ email, password });
        if (!authErr && authData?.user) {
          const role = authData.user.app_metadata?.role;
          if (role !== 'admin') return fail(res, 'This account does not have admin access', 403);
          const token = signToken({ role: 'admin', adminId: authData.user.id, email });
          const fullName = authData.user.user_metadata?.full_name || 'Administrator';
          return ok(res, { token, fullName, email }, 'Welcome back');
        }
      } catch (authErr) {
        console.warn('[admin auth] Supabase Auth check error:', authErr.message);
      }
    }

    return fail(res, 'Invalid credentials', 401);
  } catch (e) { next(e); }
});

router.use(requireAdmin);

// ── Hall ticket release ───────────────────────────────────────────────────
//
// One settings row (key hall_ticket_release) holds both the QR link and the
// release switch. Saving the link and releasing are separate actions so the
// admin can enter + preview the QR first and publish later; students only
// ever see a ticket while released === true AND a QR link is saved.

const adminName = (req) => req.user.email || req.user.adminId || 'Administrator';

// Returns the validated href, or null when the value is not a usable link.
function parseQrUrl(value) {
  try {
    const parsedUrl = new URL(String(value || '').trim());
    if (!['http:', 'https:'].includes(parsedUrl.protocol) || parsedUrl.href.length > 2048) return null;
    return parsedUrl.href;
  } catch {
    return null;
  }
}

async function readHallTicketRelease() {
  const { data, error } = await supabase
    .from('settings').select('value').eq('key', HALL_TICKET_RELEASE_KEY).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data?.value) throw new Error('Hall ticket release settings are missing; apply the latest database migration');
  return data.value;
}

async function writeHallTicketRelease(value) {
  const { data, error } = await supabase.from('settings')
    .update({ value, updated_at: new Date().toISOString() })
    .eq('key', HALL_TICKET_RELEASE_KEY)
    .select('value')
    .single();
  if (error) throw new Error(error.message);
  return data.value;
}

const releaseView = (release, eligibleCount) => {
  const isPublished = release.released === true && Boolean(release.qrUrl);
  return {
    released: isPublished,
    releasedAt: release.releasedAt || null,
    releasedBy: release.releasedBy || null,
    unreleasedAt: release.unreleasedAt || null,
    unreleasedBy: release.unreleasedBy || null,
    qrUrl: release.qrUrl || '',
    qrUpdatedAt: release.qrUpdatedAt || null,
    qrUpdatedBy: release.qrUpdatedBy || null,
    examUrl: release.examUrl || '',
    examUpdatedAt: release.examUpdatedAt || null,
    examUpdatedBy: release.examUpdatedBy || null,
    eligibleCount,
    accessCount: isPublished ? eligibleCount : 0,
  };
};

async function countEligibleHallTickets() {
  const { count, error } = await supabase.from('registrations').select('id', { count: 'exact', head: true })
    .eq('payment_status', 'SUCCESS').not('hall_ticket_number', 'is', null);
  if (error) throw new Error(error.message);
  return count || 0;
}

router.get('/hall-tickets/release', async (_req, res, next) => {
  try {
    const [release, eligibleCount] = await Promise.all([readHallTicketRelease(), countEligibleHallTickets()]);
    return ok(res, releaseView(release, eligibleCount));
  } catch (e) {
    if (!env.isProduction) {
      return ok(res, {
        released: false, releasedAt: null, releasedBy: null, unreleasedAt: null, unreleasedBy: null,
        qrUrl: '', qrUpdatedAt: null, qrUpdatedBy: null, examUrl: '', examUpdatedAt: null, examUpdatedBy: null,
        eligibleCount: 0, accessCount: 0
      });
    }
    next(e);
  }
});

// POST /api/admin/hall-tickets/qr { qrUrl, examUrl? } — saves QR link and optional exam link
router.post('/hall-tickets/qr', async (req, res, next) => {
  try {
    const current = await readHallTicketRelease();
    let qrUrl = current.qrUrl || '';
    let examUrl = current.examUrl || '';
    let qrChanged = false;
    let examChanged = false;

    if (req.body.qrUrl !== undefined && req.body.qrUrl !== null) {
      const parsedQr = parseQrUrl(req.body.qrUrl);
      if (!parsedQr) return fail(res, 'Enter a valid HTTP or HTTPS QR link (maximum 2048 characters)', 400);
      qrUrl = parsedQr;
      qrChanged = qrUrl !== current.qrUrl;
    }

    if (req.body.examUrl !== undefined && req.body.examUrl !== null) {
      const trimmedExam = String(req.body.examUrl).trim();
      if (trimmedExam) {
        const parsedExam = parseQrUrl(trimmedExam);
        if (!parsedExam) return fail(res, 'Enter a valid HTTP or HTTPS Exam link (maximum 2048 characters)', 400);
        examUrl = parsedExam;
      } else {
        examUrl = '';
      }
      examChanged = examUrl !== current.examUrl;
    }

    const now = new Date().toISOString();
    const saved = await writeHallTicketRelease({
      ...current,
      qrUrl,
      examUrl,
      ...(qrChanged ? { qrUpdatedAt: now, qrUpdatedBy: adminName(req) } : {}),
      ...(examChanged ? { examUpdatedAt: now, examUpdatedBy: adminName(req) } : {}),
    });
    return ok(res, releaseView(saved, await countEligibleHallTickets()), 'Settings updated successfully');
  } catch (e) { next(e); }
});

// POST /api/admin/hall-tickets/exam-link { examUrl } — saves online exam portal link
router.post('/hall-tickets/exam-link', async (req, res, next) => {
  try {
    const trimmed = String(req.body.examUrl || '').trim();
    let examUrl = '';
    if (trimmed) {
      const parsed = parseQrUrl(trimmed);
      if (!parsed) return fail(res, 'Enter a valid HTTP or HTTPS Exam link (maximum 2048 characters)', 400);
      examUrl = parsed;
    }

    const current = await readHallTicketRelease();
    const now = new Date().toISOString();
    const saved = await writeHallTicketRelease({
      ...current,
      examUrl,
      examUpdatedAt: now,
      examUpdatedBy: adminName(req),
    });
    return ok(res, releaseView(saved, await countEligibleHallTickets()), 'Online exam link updated successfully');
  } catch (e) { next(e); }
});

// POST /api/admin/hall-tickets/release { released, qrUrl?, examUrl? }
router.post('/hall-tickets/release', async (req, res, next) => {
  try {
    if (req.body.released !== true && req.body.released !== false) {
      return fail(res, 'A boolean released value is required', 400);
    }

    const current = await readHallTicketRelease();
    const now = new Date().toISOString();
    let nextRelease;
    if (req.body.released) {
      let qrUrl = current.qrUrl || '';
      let qrChanged = false;
      if (req.body.qrUrl !== undefined && String(req.body.qrUrl).trim() !== '') {
        qrUrl = parseQrUrl(req.body.qrUrl);
        if (!qrUrl) return fail(res, 'Enter a valid HTTP or HTTPS QR link (maximum 2048 characters)', 400);
        qrChanged = qrUrl !== current.qrUrl;
      }
      if (!qrUrl) return fail(res, 'Save a QR link before releasing hall tickets', 400);

      let examUrl = current.examUrl || '';
      let examChanged = false;
      if (req.body.examUrl !== undefined && String(req.body.examUrl).trim() !== '') {
        examUrl = parseQrUrl(req.body.examUrl) || examUrl;
        examChanged = examUrl !== current.examUrl;
      }

      nextRelease = {
        ...current,
        released: true,
        releasedAt: now,
        releasedBy: adminName(req),
        qrUrl,
        examUrl,
        ...(qrChanged ? { qrUpdatedAt: now, qrUpdatedBy: adminName(req) } : {}),
        ...(examChanged ? { examUpdatedAt: now, examUpdatedBy: adminName(req) } : {}),
      };
    } else {
      nextRelease = { ...current, released: false, unreleasedAt: now, unreleasedBy: adminName(req) };
    }

    const saved = await writeHallTicketRelease(nextRelease);
    return ok(res, releaseView(saved, await countEligibleHallTickets()),
      req.body.released ? 'Hall tickets released' : 'Hall tickets unreleased');
  } catch (e) { next(e); }
});

// ── Dashboard stats ───────────────────────────────────────────────────────

// GET /api/admin/stats — aggregated in Postgres (scales to lakhs of rows)
router.get('/stats', async (_req, res, next) => {
  try {
    const { data, error } = await supabase.rpc('get_admin_stats');
    if (error) throw new Error(error.message);
    return ok(res, data);
  } catch (e) {
    if (!env.isProduction) {
      console.warn('[admin stats] DB rpc failed, returning fallback:', e.message);
      return ok(res, {
        totalRegistrations: 0,
        pendingRegistrations: 0,
        paidRegistrations: 0,
        successfulPayments: 0,
        totalRevenue: 0,
        failedPayments: 0,
        newMessages: 0,
        last7Days: [],
        byState: {},
        byClass: {},
      });
    }
    next(e);
  }
});

// ── Registrations ─────────────────────────────────────────────────────────

// GET /api/admin/registrations?search=&state=&classLevel=&paymentStatus=&page=&pageSize=
router.get('/registrations', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize || '20', 10)));

    // payment_date lives on `payments`, not `registrations` - resolve it to a
    // list of registration ids BEFORE the main query so it can be ANDed in
    // like every other filter. Doing this as a join instead (e.g.
    // `.select('*, payments!inner(...)')`) would duplicate a registration's
    // row once per matching payment attempt, corrupting both the page of
    // results and the `count: 'exact'` total.
    let paymentDateRegIds = null;
    if (req.query.paymentDateFrom || req.query.paymentDateTo) {
      let pq = supabase.from('payments').select('registration_id');
      if (req.query.paymentDateFrom) pq = pq.gte('payment_date', req.query.paymentDateFrom);
      if (req.query.paymentDateTo) pq = pq.lte('payment_date', `${req.query.paymentDateTo}T23:59:59.999Z`);
      const { data: payRows, error: payErr } = await pq;
      if (payErr) throw new Error(payErr.message);
      paymentDateRegIds = [...new Set((payRows || []).map((r) => r.registration_id))];
      if (paymentDateRegIds.length === 0) {
        return ok(res, { rows: [], total: 0, page, pageSize });
      }
    }

    let q = supabase.from('registrations').select('*', { count: 'exact' });

    if (req.query.search) {
      const s = sanitizeSearchTerm(req.query.search);
      if (s) {
        q = q.or(
          `registration_id.ilike.%${s}%,full_name.ilike.%${s}%,mobile.ilike.%${s}%,email.ilike.%${s}%,aadhaar_number.ilike.%${s}%,hall_ticket_number.ilike.%${s}%`
        );
      }
    }
    // Dedicated single-field filters - AND-combinable with the fuzzy search
    // above and with each other (each .ilike()/.eq() call narrows the same
    // query further; only .or() above produces OR logic).
    if (req.query.registrationId) q = q.ilike('registration_id', `%${capText(req.query.registrationId)}%`);
    if (req.query.studentName) q = q.ilike('full_name', `%${capText(req.query.studentName)}%`);
    if (req.query.schoolName) q = q.ilike('school_name', `%${capText(req.query.schoolName)}%`);
    if (req.query.district) q = q.ilike('district', `%${capText(req.query.district)}%`);
    if (req.query.referralCode) q = q.ilike('referral_number', `%${capText(req.query.referralCode)}%`);
    if (req.query.state) q = q.eq('state', req.query.state);
    if (req.query.classLevel) q = q.eq('student_class', req.query.classLevel);
    if (req.query.paymentStatus) q = q.eq('payment_status', req.query.paymentStatus);
    if (req.query.schoolType) q = q.eq('school_type', req.query.schoolType);
    // BDM Portal filters — additive, existing filters above are untouched.
    if (req.query.registeredByRole) q = q.eq('registered_by_role', req.query.registeredByRole);
    if (req.query.bdmId) q = q.eq('registered_by_bdm_id', req.query.bdmId);
    if (req.query.paymentMethod) q = q.eq('payment_method', req.query.paymentMethod);
    if (req.query.dateFrom) q = q.gte('created_at', req.query.dateFrom);
    if (req.query.dateTo) q = q.lte('created_at', `${req.query.dateTo}T23:59:59.999Z`);
    // Registration/application progress - there's no separate "registration
    // status" or "application status" column; both map to these
    // step-completion flags, the only real signal of how far a registration
    // got. Kept mutually exclusive so the dropdown reads cleanly.
    if (req.query.registrationStatus === 'BASIC_PENDING') {
      q = q.eq('step_completed_basic', false);
    } else if (req.query.registrationStatus === 'DOCUMENTS_PENDING') {
      q = q.eq('step_completed_basic', true).eq('step_completed_documents', false);
    } else if (req.query.registrationStatus === 'PAYMENT_PENDING') {
      q = q.eq('step_completed_documents', true).eq('step_completed_payment', false);
    } else if (req.query.registrationStatus === 'COMPLETED') {
      q = q.eq('step_completed_payment', true);
    }
    if (paymentDateRegIds) q = q.in('registration_id', paymentDateRegIds);

    const from = (page - 1) * pageSize;
    const { data, count, error } = await q.order('created_at', { ascending: false }).range(from, from + pageSize - 1);
    if (error) throw new Error(error.message);
    const rows = await Promise.all(data.map((r) => withResolvedMedia(mapRegistration(r))));
    return ok(res, { rows, total: count, page, pageSize });
  } catch (e) { next(e); }
});

// GET /api/admin/payments/export.csv
router.get('/payments/export.csv', async (_req, res, next) => {
  try {
    const { data, error } = await supabase.from('payments').select('*').order('created_at');
    if (error) throw new Error(error.message);
    const cols = ['txnid', 'registration_id', 'student_name', 'amount', 'status', 'gateway', 'easepay_id', 'mobile', 'email', 'payment_date', 'created_at'];
    const csv = [cols.join(','), ...data.map((r) => cols.map((c) => csvCell(r[c])).join(','))].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename=gtst-payments-${Date.now()}.csv`);
    return res.send('﻿' + csv);
  } catch (e) { next(e); }
});

// GET /api/admin/registrations/export.csv
router.get('/registrations/export.csv', async (_req, res, next) => {
  try {
    const { data, error } = await supabase.from('registrations').select('*').order('created_at');
    if (error) throw new Error(error.message);
    const cols = [
      'registration_id', 'full_name', 'gender', 'dob', 'student_class', 'parent_name', 'mobile', 'email',
      'school_type', 'school_name', 'state', 'district', 'city_village', 'pincode', 'payment_status',
      'amount', 'txnid', 'hall_ticket_number', 'created_at',
    ];
    const csv = [cols.join(','), ...data.map((r) => cols.map((c) => csvCell(r[c])).join(','))].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename=gtst-registrations-${Date.now()}.csv`);
    return res.send('﻿' + csv);
  } catch (e) { next(e); }
});

// GET /api/admin/registrations/:registrationId  (with payment history)
router.get('/registrations/:registrationId', async (req, res, next) => {
  try {
    const { data: reg, error } = await supabase
      .from('registrations').select('*').eq('registration_id', req.params.registrationId).maybeSingle();
    if (error) throw new Error(error.message);
    if (!reg) return fail(res, 'Registration not found', 404);
    const { data: payments } = await supabase
      .from('payments').select('*').eq('registration_id', reg.registration_id).order('created_at', { ascending: false });
    return ok(res, { registration: await withResolvedMedia(mapRegistration(reg)), payments: payments || [] });
  } catch (e) { next(e); }
});

// PATCH /api/admin/registrations/:registrationId — edit fields / force payment status
router.patch('/registrations/:registrationId', async (req, res, next) => {
  try {
    const allowed = {
      fullName: 'full_name', gender: 'gender', parentName: 'parent_name', mobile: 'mobile', email: 'email',
      schoolType: 'school_type', schoolName: 'school_name', schoolAddress: 'school_address',
      cityVillage: 'city_village', state: 'state', district: 'district', pincode: 'pincode',
      studentClass: 'student_class', paymentStatus: 'payment_status', medium: 'medium',
    };
    const update = { updated_at: new Date().toISOString() };
    for (const [k, col] of Object.entries(allowed)) {
      if (req.body[k] !== undefined) update[col] = req.body[k];
    }
    if (update.payment_status === 'SUCCESS') update.step_completed_payment = true;

    let { data: reg, error } = await supabase
      .from('registrations').update(update).eq('registration_id', req.params.registrationId).select('*').single();
    if (error) throw new Error(error.message);

    if (reg.payment_status === 'SUCCESS' && !reg.hall_ticket_number) {
      const ht = await nextHallTicketNumber(reg);
      const { data: reg2 } = await supabase
        .from('registrations').update({ hall_ticket_number: ht }).eq('id', reg.id).select('*').single();
      if (reg2) reg = reg2;
    }
    return ok(res, await withResolvedMedia(mapRegistration(reg)), 'Registration updated');
  } catch (e) { next(e); }
});

// DELETE /api/admin/registrations/:registrationId
router.delete('/registrations/:registrationId', async (req, res, next) => {
  try {
    const { error } = await supabase.from('registrations').delete().eq('registration_id', req.params.registrationId);
    if (error) throw new Error(error.message);
    return ok(res, null, 'Registration deleted');
  } catch (e) { next(e); }
});

// ── Payments ──────────────────────────────────────────────────────────────

// GET /api/admin/payments?status=&search=&page=&pageSize=
router.get('/payments', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize || '20', 10)));
    let q = supabase.from('payments').select('*', { count: 'exact' });
    if (req.query.status) q = q.eq('status', req.query.status);
    if (req.query.search) {
      const s = sanitizeSearchTerm(req.query.search);
      if (s) q = q.or(`txnid.ilike.%${s}%,registration_id.ilike.%${s}%,student_name.ilike.%${s}%,mobile.ilike.%${s}%`);
    }
    const from = (page - 1) * pageSize;
    const { data, count, error } = await q.order('created_at', { ascending: false }).range(from, from + pageSize - 1);
    if (error) throw new Error(error.message);
    return ok(res, {
      rows: data.map((p) => ({
        txnid: p.txnid, registrationId: p.registration_id, studentName: p.student_name,
        amount: Number(p.amount), status: p.status, easepayId: p.easepay_id, gateway: p.gateway,
        mobile: p.mobile, email: p.email, paymentDate: p.payment_date, createdAt: p.created_at,
      })),
      total: count, page, pageSize,
    });
  } catch (e) { next(e); }
});

// GET /api/admin/failure-logs — recent payment failure reports from the frontend
router.get('/failure-logs', async (_req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('payment_failure_logs').select('*').order('created_at', { ascending: false }).limit(100);
    if (error) throw new Error(error.message);
    return ok(res, data);
  } catch (e) { next(e); }
});

// ── Contact messages ──────────────────────────────────────────────────────

router.get('/messages', async (req, res, next) => {
  try {
    let q = supabase.from('contact_messages').select('*', { count: 'exact' });
    if (req.query.status) q = q.eq('status', req.query.status);
    const { data, count, error } = await q.order('created_at', { ascending: false }).limit(200);
    if (error) throw new Error(error.message);
    return ok(res, { rows: data, total: count });
  } catch (e) { next(e); }
});

router.patch('/messages/:id', async (req, res, next) => {
  try {
    const status = ['new', 'read', 'resolved'].includes(req.body.status) ? req.body.status : 'read';
    const { error } = await supabase.from('contact_messages').update({ status }).eq('id', req.params.id);
    if (error) throw new Error(error.message);
    return ok(res, null, 'Updated');
  } catch (e) { next(e); }
});

router.delete('/messages/:id', async (req, res, next) => {
  try {
    const { error } = await supabase.from('contact_messages').delete().eq('id', req.params.id);
    if (error) throw new Error(error.message);
    return ok(res, null, 'Message deleted');
  } catch (e) { next(e); }
});

// ── Study materials ───────────────────────────────────────────────────────

router.get('/materials', async (_req, res, next) => {
  try {
    const { data, error } = await supabase.from('study_materials').select('*').order('class_level').order('subject');
    if (error) throw new Error(error.message);
    return ok(res, data);
  } catch (e) { next(e); }
});

// POST /api/admin/materials — multipart: file + fields classLevel, subject, title, description
router.post('/materials', materialUpload.single('file'), async (req, res, next) => {
  try {
    const { classLevel, subject, title, description } = req.body;
    if (!classLevel || !subject || !title) return fail(res, 'classLevel, subject and title are required', 400);
    if (!['6', '7', '8', '9'].includes(String(classLevel))) return fail(res, 'classLevel must be one of: 6, 7, 8, 9', 400);
    let fileUrl = req.body.fileUrl || null;
    let fileSize = null;
    if (req.file) {
      fileUrl = await uploadToBucket(BUCKETS.materials, req.file, `class-${classLevel}`);
      fileSize = `${(req.file.size / (1024 * 1024)).toFixed(2)} MB`;
    }
    if (!fileUrl) return fail(res, 'A file or fileUrl is required', 400);
    const { data, error } = await supabase.from('study_materials').insert({
      class_level: String(classLevel), subject, title, description: description || null,
      file_url: fileUrl, file_size: fileSize,
    }).select('*').single();
    if (error) throw new Error(error.message);
    return ok(res, data, 'Material added');
  } catch (e) { next(e); }
});

// PATCH /api/admin/materials/:id — edit metadata (title, description, class, subject)
router.patch('/materials/:id', async (req, res, next) => {
  try {
    const update = {};
    if (req.body.title) update.title = String(req.body.title).slice(0, 300);
    if (req.body.description !== undefined) update.description = String(req.body.description || '').slice(0, 1000) || null;
    if (req.body.classLevel && ['6', '7', '8', '9'].includes(String(req.body.classLevel))) {
      update.class_level = String(req.body.classLevel);
    }
    if (req.body.subject) update.subject = String(req.body.subject).slice(0, 80);
    const { data, error } = await supabase
      .from('study_materials').update(update).eq('id', req.params.id).select('*').single();
    if (error) throw new Error(error.message);
    return ok(res, data, 'Material updated');
  } catch (e) { next(e); }
});

router.delete('/materials/:id', async (req, res, next) => {
  try {
    const { error } = await supabase.from('study_materials').delete().eq('id', req.params.id);
    if (error) throw new Error(error.message);
    return ok(res, null, 'Material deleted');
  } catch (e) { next(e); }
});

// ── Admin account management ─────────────────────────────────────────────

router.get('/admins', async (_req, res, next) => {
  try {
    const { data, error } = await supabase.from('admins').select('id, email, full_name, created_at').order('created_at');
    if (error) throw new Error(error.message);
    return ok(res, data);
  } catch (e) { next(e); }
});

// POST /api/admin/admins { email, password, fullName }
router.post('/admins', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const { password, fullName } = req.body;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail(res, 'A valid email is required', 400);
    if (!password || String(password).length < 8) return fail(res, 'Password must be at least 8 characters', 400);
    const hash = await bcrypt.hash(String(password), 10);
    const { data, error } = await supabase.from('admins')
      .insert({ email, password_hash: hash, full_name: String(fullName || 'Administrator').slice(0, 120) })
      .select('id, email, full_name, created_at').single();
    if (error) {
      if (String(error.message).includes('duplicate')) return fail(res, 'An admin with this email already exists', 409);
      throw new Error(error.message);
    }
    return ok(res, data, 'Admin account created');
  } catch (e) { next(e); }
});

router.delete('/admins/:id', async (req, res, next) => {
  try {
    if (req.user && req.user.adminId === req.params.id) {
      return fail(res, 'You cannot delete your own account', 400);
    }
    const { count } = await supabase.from('admins').select('id', { count: 'exact', head: true });
    if (count <= 1) return fail(res, 'Cannot delete the last admin account', 400);
    const { error } = await supabase.from('admins').delete().eq('id', req.params.id);
    if (error) throw new Error(error.message);
    return ok(res, null, 'Admin removed');
  } catch (e) { next(e); }
});

// ── BDM management ────────────────────────────────────────────────────────
// Everything here is admin-only (this whole router sits behind
// router.use(requireAdmin) above) — a BDM has no access to any of it, per
// requirement #15/#21 (a BDM must not be able to change their own cash
// permission or see other BDMs).

// GET /api/admin/bdms — list all BDMs with their registration counts
router.get('/bdms', async (_req, res, next) => {
  try {
    const { data: bdms, error } = await supabase.from('bdms').select('*').order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    const { data: stats, error: statsErr } = await supabase.rpc('get_admin_stats');
    if (statsErr) throw new Error(statsErr.message);
    // Per-BDM counts in one grouped query rather than N queries.
    const { data: counts } = await supabase
      .from('registrations')
      .select('registered_by_bdm_id, payment_method, payment_status')
      .eq('registered_by_role', 'BDM');
    const countFor = (bdmId) => {
      const rows = (counts || []).filter((r) => r.registered_by_bdm_id === bdmId);
      return {
        total: rows.length,
        online: rows.filter((r) => r.payment_method === 'ONLINE' && r.payment_status === 'SUCCESS').length,
        cash: rows.filter((r) => r.payment_method === 'CASH' && r.payment_status === 'SUCCESS').length,
        free: rows.filter((r) => r.payment_method === 'FREE' && r.payment_status === 'SUCCESS').length,
      };
    };
    return ok(res, {
      rows: bdms.map((b) => ({ ...bdmSvc.mapBdm(b), registrations: countFor(b.id) })),
      totals: { totalBdms: stats.totalBdms, activeBdms: stats.activeBdms },
    });
  } catch (e) { next(e); }
});

// GET /api/admin/bdms/:id
router.get('/bdms/:id', async (req, res, next) => {
  try {
    const bdm = await bdmSvc.findBdmById(req.params.id);
    if (!bdm) return fail(res, 'BDM not found', 404);
    return ok(res, bdmSvc.mapBdm(bdm));
  } catch (e) { next(e); }
});

// POST /api/admin/bdms  { email, password, fullName, phone }
router.post('/bdms', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const { password, fullName, phone } = req.body;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail(res, 'A valid email is required', 400);
    if (!fullName || String(fullName).trim().length < 2) return fail(res, 'Full name is required', 400);
    if (!password || String(password).length < 8) return fail(res, 'Password must be at least 8 characters', 400);
    const bdmCode = await nextBdmCode();
    const hash = await bcrypt.hash(String(password), 10);
    const { data, error } = await supabase.from('bdms')
      .insert({
        bdm_code: bdmCode,
        email,
        password_hash: hash,
        full_name: String(fullName).slice(0, 120),
        phone: phone ? String(phone).replace(/\D/g, '').slice(0, 10) : null,
      })
      .select('*').single();
    if (error) {
      if (String(error.message).includes('duplicate')) return fail(res, 'A BDM with this email already exists', 409);
      throw new Error(error.message);
    }
    return ok(res, bdmSvc.mapBdm(data), 'BDM account created');
  } catch (e) { next(e); }
});

// PATCH /api/admin/bdms/:id  { fullName, phone, email, isActive }
router.patch('/bdms/:id', async (req, res, next) => {
  try {
    const update = { updated_at: new Date().toISOString() };
    if (req.body.fullName !== undefined) update.full_name = String(req.body.fullName).slice(0, 120);
    if (req.body.phone !== undefined) update.phone = req.body.phone ? String(req.body.phone).replace(/\D/g, '').slice(0, 10) : null;
    if (req.body.email !== undefined) {
      const email = String(req.body.email).trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail(res, 'A valid email is required', 400);
      update.email = email;
    }
    if (req.body.isActive !== undefined) update.is_active = Boolean(req.body.isActive);
    const { data, error } = await supabase.from('bdms').update(update).eq('id', req.params.id).select('*').single();
    if (error) {
      if (String(error.message).includes('duplicate')) return fail(res, 'A BDM with this email already exists', 409);
      throw new Error(error.message);
    }
    return ok(res, bdmSvc.mapBdm(data), 'BDM updated');
  } catch (e) { next(e); }
});

// PATCH /api/admin/bdms/:id/cash-permission  { enabled: true|false }
// Split out from the generic PATCH above on purpose — this is the one
// field a BDM must never be able to set on themselves (see requirement
// #10/#15), so it gets its own narrow, clearly-audited endpoint.
router.patch('/bdms/:id/cash-permission', async (req, res, next) => {
  try {
    if (typeof req.body.enabled !== 'boolean') return fail(res, 'enabled (boolean) is required', 400);
    const { data, error } = await supabase.from('bdms')
      .update({ cash_payment_enabled: req.body.enabled, updated_at: new Date().toISOString() })
      .eq('id', req.params.id).select('*').single();
    if (error) throw new Error(error.message);
    if (!data) return fail(res, 'BDM not found', 404);
    return ok(res, bdmSvc.mapBdm(data), req.body.enabled ? 'Cash payment permission enabled' : 'Cash payment permission disabled');
  } catch (e) { next(e); }
});

// POST /api/admin/bdms/:id/reset-password  { newPassword }
router.post('/bdms/:id/reset-password', async (req, res, next) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || String(newPassword).length < 8) return fail(res, 'Password must be at least 8 characters', 400);
    const hash = await bcrypt.hash(String(newPassword), 10);
    const { data, error } = await supabase.from('bdms')
      .update({ password_hash: hash, updated_at: new Date().toISOString() })
      .eq('id', req.params.id).select('id').single();
    if (error) throw new Error(error.message);
    if (!data) return fail(res, 'BDM not found', 404);
    return ok(res, null, 'Password reset');
  } catch (e) { next(e); }
});

router.delete('/bdms/:id', async (req, res, next) => {
  try {
    const { error } = await supabase.from('bdms').delete().eq('id', req.params.id);
    if (error) throw new Error(error.message);
    return ok(res, null, 'BDM removed');
  } catch (e) { next(e); }
});

// ── Settings ──────────────────────────────────────────────────────────────

router.get('/settings', async (_req, res, next) => {
  try {
    const { data, error } = await supabase.from('settings').select('*');
    if (error) throw new Error(error.message);
    const map = {};
    for (const row of (data || [])) map[row.key] = row.value;
    return ok(res, map);
  } catch (e) {
    if (!env.isProduction) {
      return ok(res, {});
    }
    next(e);
  }
});

router.put('/settings', async (req, res, next) => {
  try {
    const entries = Object.entries(req.body || {});
    for (const [key, value] of entries) {
      const { error } = await supabase.from('settings').upsert({ key, value, updated_at: new Date().toISOString() });
      if (error) throw new Error(error.message);
    }
    return ok(res, null, 'Settings saved');
  } catch (e) { next(e); }
});

// ── Seed helper (called on boot) ──────────────────────────────────────────
async function ensureSeedAdmin() {
  const { data } = await supabase.from('admins').select('id').limit(1);
  if (data && data.length) return;
  const hash = await bcrypt.hash(env.adminSeed.password, 10);
  const { error } = await supabase.from('admins').insert({
    email: env.adminSeed.email.toLowerCase(),
    password_hash: hash,
    full_name: 'GLF Administrator',
  });
  if (!error) console.log(`[seed] Admin account created: ${env.adminSeed.email}`);
}

module.exports = { router, ensureSeedAdmin };
