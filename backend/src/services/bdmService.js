const bcrypt = require('bcryptjs');
const { supabase } = require('../config/supabase');
const { HttpError } = require('../middleware/errorHandler');
const { mapRegistration } = require('../utils/normalize');
const { withResolvedMedia } = require('./registrationService');

// Public-safe shape of a bdms row — never hands back password_hash.
function mapBdm(row) {
  if (!row) return null;
  return {
    id: row.id,
    bdmCode: row.bdm_code,
    email: row.email,
    fullName: row.full_name,
    phone: row.phone,
    cashPaymentEnabled: row.cash_payment_enabled,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function findBdmById(id) {
  const { data, error } = await supabase.from('bdms').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

async function findBdmByEmail(email) {
  const { data, error } = await supabase.from('bdms').select('*').eq('email', email).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

// Called on every login AND re-checked (fresh from the DB, never from the
// JWT) before any sensitive BDM action — an admin disabling a BDM must take
// effect immediately, not after their existing token expires.
async function requireActiveBdm(bdmId) {
  const bdm = await findBdmById(bdmId);
  if (!bdm) throw new HttpError(401, 'BDM account not found');
  if (!bdm.is_active) throw new HttpError(403, 'This BDM account has been disabled. Contact the administrator.');
  return bdm;
}

async function authenticate(email, password) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !password) throw new HttpError(400, 'Email and password are required');
  const bdm = await findBdmByEmail(cleanEmail);
  if (!bdm || !(await bcrypt.compare(String(password), bdm.password_hash))) {
    throw new HttpError(401, 'Invalid credentials');
  }
  if (!bdm.is_active) throw new HttpError(403, 'This BDM account has been disabled. Contact the administrator.');
  return bdm;
}

async function dashboardSummary(bdmId) {
  const bdm = await requireActiveBdm(bdmId);
  const { data: stats, error } = await supabase.rpc('get_bdm_stats', { p_bdm_id: bdmId });
  if (error) throw new Error(error.message);

  const { data: recentRows, error: recentErr } = await supabase
    .from('registrations')
    .select('*')
    .eq('registered_by_bdm_id', bdmId)
    .order('created_at', { ascending: false })
    .limit(10);
  if (recentErr) throw new Error(recentErr.message);

  return {
    bdm: mapBdm(bdm),
    stats,
    recentRegistrations: (recentRows || []).map(mapRegistration),
  };
}

async function listOwnRegistrations(bdmId, { page = 1, pageSize = 20, search = '', paymentMethod = '', paymentStatus = '' } = {}) {
  await requireActiveBdm(bdmId);
  const p = Math.max(1, parseInt(page, 10) || 1);
  const size = Math.min(100, Math.max(1, parseInt(pageSize, 10) || 20));

  let q = supabase.from('registrations').select('*', { count: 'exact' }).eq('registered_by_bdm_id', bdmId);
  if (search) {
    const s = String(search).replace(/[^a-zA-Z0-9 @._+-]/g, '').trim().slice(0, 100);
    if (s) q = q.or(`registration_id.ilike.%${s}%,full_name.ilike.%${s}%,mobile.ilike.%${s}%`);
  }
  if (paymentMethod) q = q.eq('payment_method', paymentMethod);
  if (paymentStatus) q = q.eq('payment_status', paymentStatus);

  const from = (p - 1) * size;
  const { data, count, error } = await q.order('created_at', { ascending: false }).range(from, from + size - 1);
  if (error) throw new Error(error.message);
  const rows = await Promise.all(data.map((r) => withResolvedMedia(mapRegistration(r))));
  return { rows, total: count, page: p, pageSize: size };
}

// A BDM may only ever look at / act on their own registrations — this is
// the check every bdm.routes.js handler that takes a :registrationId must
// call before doing anything with the row.
async function assertOwnsRegistration(bdmId, registration) {
  if (!registration || registration.registered_by_role !== 'BDM' || registration.registered_by_bdm_id !== bdmId) {
    throw new HttpError(403, 'This registration does not belong to you');
  }
}

// Registrations this BDM started but hasn't gotten to a successful payment
// on yet — whatever step they stopped at (student details not finished,
// documents not finished, or payment never completed/failed). The query is
// scoped to registered_by_bdm_id the same way listOwnRegistrations is, so a
// BDM can only ever see their own — never another BDM's stalled work.
// "Completed" leaves this list on its own the moment payment_status flips
// to SUCCESS (via the existing settlePayment()/createCashPayment() paths),
// no separate bookkeeping needed.
async function listPendingRegistrations(bdmId) {
  await requireActiveBdm(bdmId);
  const { data, error } = await supabase
    .from('registrations')
    .select('*')
    .eq('registered_by_bdm_id', bdmId)
    .neq('payment_status', 'SUCCESS')
    .order('updated_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []).map(mapRegistration);
}

module.exports = {
  mapBdm,
  findBdmById,
  findBdmByEmail,
  requireActiveBdm,
  authenticate,
  dashboardSummary,
  listOwnRegistrations,
  listPendingRegistrations,
  assertOwnsRegistration,
};
