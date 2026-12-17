const { supabase } = require('../config/supabase');
const env = require('../config/env');
const { newTxnId, nextHallTicketNumber } = require('../utils/ids');
const { forwardHash, verifyResponseHash } = require('../utils/easebuzz');
const { feeForSchoolType, mapRegistration } = require('../utils/normalize');
const { findByRegistrationId } = require('./registrationService');
const { sendRegistrationSuccessSms } = require('../providers/smsProvider');
const { HttpError } = require('../middleware/errorHandler');

// NOTE: Easebuzz rejects special characters in productinfo (the "+" in
// "GTST+" fails their parameter validation) — letters/digits/spaces only.
const PRODUCT_INFO = 'GTST Scholarship Exam Registration';

async function findPaymentByTxnid(txnid) {
  const { data, error } = await supabase.from('payments').select('*').eq('txnid', txnid).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

async function latestPaymentForRegistration(registrationId) {
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .eq('registration_id', registrationId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

function mapPayment(payment, registration) {
  return {
    txnid: payment.txnid,
    registrationId: payment.registration_id,
    amount: Number(payment.amount),
    studentName: payment.student_name,
    paymentStatus: payment.status,
    status: payment.status,
    easepayId: payment.easepay_id,
    paymentDate: payment.payment_date || payment.created_at,
    hallTicketNumber: registration ? registration.hall_ticket_number : null,
    schoolName: registration ? registration.school_name : null,
    class: registration ? registration.student_class : null,
    studentClass: registration ? registration.student_class : null,
    classLevel: registration ? registration.student_class : null,
    // Who actually registered this student — 'BDM' or 'STUDENT'. This is the
    // authoritative signal the frontend uses to route the payment-success /
    // payment-failure pages back to the right portal, instead of inferring
    // it from browser-storage flags (glf_bdm_token / studentLoggedIn) that
    // can go stale in either direction on a shared device.
    registeredByRole: registration ? (registration.registered_by_role || 'STUDENT') : 'STUDENT',
  };
}

// ── Create order ──────────────────────────────────────────────────────────
// Amount is ALWAYS re-derived server-side from the registration's school type.
async function createOrder({ registrationId, email, mobile, studentName, ownerMobile, origin }) {
  if (!registrationId) throw new HttpError(400, 'registrationId is required — save your registration first');
  const registration = await findByRegistrationId(registrationId);
  if (!registration) throw new HttpError(404, 'Registration not found — please complete the form first');
  if (registration.payment_status === 'SUCCESS') {
    throw new HttpError(409, 'Payment has already been completed for this registration');
  }
  // Registration IDs are sequential - without this, anyone could create (and,
  // while the gateway runs in mock mode, complete) a payment order for a
  // registrationId that isn't theirs, marking someone else's application
  // paid and issuing them a hall ticket.
  if (registration.mobile && (!ownerMobile || ownerMobile !== registration.mobile)) {
    throw new HttpError(403, 'This registration belongs to a different mobile number');
  }

  const amount = feeForSchoolType(registration.school_type);
  const amountStr = amount.toFixed(2);
  const txnid = newTxnId();
  // Easebuzz allows only plain letters in firstname — strip anything else
  const firstName =
    (studentName || registration.full_name || 'Student')
      .split(' ')[0]
      .replace(/[^A-Za-z]/g, '') || 'Student';
  const payEmail = email || registration.email || 'noreply@givelaurelsfoundation.com';
  const payPhone = mobile || registration.mobile;

  const { error } = await supabase.from('payments').insert({
    txnid,
    registration_id: registration.registration_id,
    amount,
    email: payEmail,
    mobile: payPhone,
    student_name: studentName || registration.full_name,
    product_info: PRODUCT_INFO,
    status: 'CREATED',
    gateway: env.easebuzz.configured ? 'easebuzz' : 'mock',
  });
  if (error) throw new Error(error.message);

  await supabase
    .from('registrations')
    .update({ txnid, amount, payment_status: 'INITIATED', updated_at: new Date().toISOString() })
    .eq('id', registration.id);

  // Prefer the origin the request actually arrived on (works on vercel.app
  // previews and the custom domain alike); env BACKEND_URL is the fallback.
  const returnUrl = `${origin || env.backendUrl}/api/payment/easebuzz-return`;

  const base = {
    txnid,
    amount: amountStr,
    productInfo: PRODUCT_INFO,
    firstName,
    email: payEmail,
    phone: payPhone,
    returnUrl,
    udf1: registration.registration_id,
    udf2: '',
    udf3: '',
    udf4: '',
    udf5: '',
  };

  if (!env.easebuzz.configured) {
    // No gateway keys yet: point the checkout form at the local mock gateway
    // so the entire flow works end-to-end in real time.
    return { ...base, easebuzzUrl: `${env.backendUrl}/api/payment/mock-checkout`, key: 'MOCK', hash: 'MOCK' };
  }

  const hash = forwardHash(
    {
      key: env.easebuzz.key,
      txnid,
      amount: amountStr,
      productinfo: PRODUCT_INFO,
      firstname: firstName,
      email: payEmail,
      udf1: base.udf1,
    },
    env.easebuzz.salt
  );

  return { ...base, easebuzzUrl: env.easebuzz.payUrl, key: env.easebuzz.key, hash };
}

// ── Cash payment (BDM-collected) ──────────────────────────────────────────
// Deliberately NOT a second "mark this paid" code path: it creates a
// `payments` row exactly like createOrder() does (same amount derivation,
// same txnid scheme), just with gateway='cash' instead of 'easebuzz'/'mock',
// then hands off to settlePayment() — the one function that flips
// payment_status, generates the hall ticket and sends the confirmation SMS.
// That keeps "what happens when a payment succeeds" defined in exactly one
// place regardless of which gateway (or non-gateway) produced the SUCCESS.
async function createCashPayment({ registrationId, bdmId }) {
  const registration = await findByRegistrationId(registrationId);
  if (!registration) throw new HttpError(404, 'Registration not found');
  if (registration.registered_by_role !== 'BDM' || registration.registered_by_bdm_id !== bdmId) {
    throw new HttpError(403, 'This registration does not belong to you');
  }
  if (registration.payment_status === 'SUCCESS') {
    throw new HttpError(409, 'Payment has already been completed for this registration');
  }

  const amount = feeForSchoolType(registration.school_type);
  const txnid = newTxnId();

  const { error } = await supabase.from('payments').insert({
    txnid,
    registration_id: registration.registration_id,
    amount,
    email: registration.email || 'noreply@givelaurelsfoundation.com',
    mobile: registration.mobile,
    student_name: registration.full_name,
    product_info: PRODUCT_INFO,
    status: 'CREATED',
    gateway: 'cash',
  });
  if (error) throw new Error(error.message);

  await supabase
    .from('registrations')
    .update({ txnid, amount, payment_method: 'CASH', updated_at: new Date().toISOString() })
    .eq('id', registration.id);

  const { payment, registration: settledRegistration } = await settlePayment({ txnid, status: 'success' });
  return { payment, registration: settledRegistration };
}

// ── Free registration (Orphan Student, BDM-verified) ───────────────────────
// Same shape as createCashPayment() above — one `payments` row (gateway
// 'free', amount 0) then settlePayment() does the actual work. No cash is
// collected and no gateway is involved, matching requirement #4 ("Do not
// redirect to a payment gateway. Do not ask the student/BDM to make any
// payment."). Gated on school_type === 'Orphan Student' AND an uploaded
// orphan_certificate_url so this can't be reached for any other school type
// even if someone hits the route directly.
async function createFreeOrphanPayment({ registrationId, bdmId }) {
  const registration = await findByRegistrationId(registrationId);
  if (!registration) throw new HttpError(404, 'Registration not found');
  if (registration.registered_by_role !== 'BDM' || registration.registered_by_bdm_id !== bdmId) {
    throw new HttpError(403, 'This registration does not belong to you');
  }
  if (registration.school_type !== 'Orphan Student') {
    throw new HttpError(400, 'This registration is not marked as an Orphan Student — use the regular payment flow');
  }
  if (!registration.orphan_certificate_url) {
    throw new HttpError(400, 'Please upload the Orphan Certificate before completing this registration');
  }
  if (registration.payment_status === 'SUCCESS') {
    throw new HttpError(409, 'This registration has already been completed');
  }

  const amount = feeForSchoolType(registration.school_type); // 0 for Orphan Student
  const txnid = newTxnId();

  const { error } = await supabase.from('payments').insert({
    txnid,
    registration_id: registration.registration_id,
    amount,
    email: registration.email || 'noreply@givelaurelsfoundation.com',
    mobile: registration.mobile,
    student_name: registration.full_name,
    product_info: `${PRODUCT_INFO} (Orphan Student - Fee Waived)`,
    status: 'CREATED',
    gateway: 'free',
  });
  if (error) throw new Error(error.message);

  await supabase
    .from('registrations')
    .update({ txnid, amount, payment_method: 'FREE', updated_at: new Date().toISOString() })
    .eq('id', registration.id);

  const { payment, registration: settledRegistration } = await settlePayment({ txnid, status: 'success' });
  return { payment, registration: settledRegistration };
}

// ── Settle a payment (single source of truth) ─────────────────────────────
async function settlePayment({ txnid, status, easepayId = '', raw = null }) {
  const payment = await findPaymentByTxnid(txnid);
  if (!payment) throw new HttpError(404, `Unknown transaction: ${txnid}`);

  const success = ['success', '1', 'true', 'completed'].includes(String(status).toLowerCase());
  const newStatus = success ? 'SUCCESS' : 'FAILED';

  if (payment.status === 'SUCCESS') {
    // Idempotent: never downgrade a successful payment.
    const registration = await findByRegistrationId(payment.registration_id);
    return { payment, registration, alreadySettled: true };
  }

  const { data: updatedPayment, error } = await supabase
    .from('payments')
    .update({
      status: newStatus,
      easepay_id: easepayId || payment.easepay_id,
      payment_date: new Date().toISOString(),
      raw_response: raw,
    })
    .eq('txnid', txnid)
    .select('*')
    .single();
  if (error) throw new Error(error.message);

  let registration = await findByRegistrationId(payment.registration_id);
  if (registration) {
    const regUpdate = {
      payment_status: newStatus,
      easepay_id: easepayId || registration.easepay_id,
      txnid,
      updated_at: new Date().toISOString(),
    };
    if (success) {
      regUpdate.step_completed_payment = true;
      if (!registration.hall_ticket_number) {
        regUpdate.hall_ticket_number = await nextHallTicketNumber(registration);
      }
    }
    const { data: updatedReg } = await supabase
      .from('registrations')
      .update(regUpdate)
      .eq('id', registration.id)
      .select('*')
      .single();
    registration = updatedReg || registration;

    if (success && registration.mobile) {
      sendRegistrationSuccessSms(registration.mobile, {
        studentName: registration.full_name,
        registrationId: registration.registration_id,
        hallTicketNumber: registration.hall_ticket_number,
      }).catch((e) => console.error('post-payment SMS failed:', e.message));
    }
  }

  return { payment: updatedPayment, registration, alreadySettled: false };
}

// ── Rebuild the checkout form for a given txnid ───────────────────────────
// Easebuzz's hosted checkout is a form POST with a signed hash - the website
// builds and submits that hidden form client-side (Register.js's
// initiateEasebuzzPayment). React Native's Linking.openURL, used by the
// native Android app, can only navigate to a bare URL (a GET with no body),
// so it can't reach the gateway that way. This deterministically rebuilds
// the exact same form fields from the stored `payments` row so the native
// app can instead open a backend route that server-renders and
// auto-submits the form (see GET /easebuzz-checkout/:txnid) - same hash
// formula as createOrder(), nothing new to keep in sync.
async function getCheckoutFormData(txnid, origin) {
  const payment = await findPaymentByTxnid(txnid);
  if (!payment) throw new HttpError(404, `Unknown transaction: ${txnid}`);
  if (payment.status !== 'CREATED') return { payment, alreadySettled: true };

  const firstName = (payment.student_name || 'Student').split(' ')[0].replace(/[^A-Za-z]/g, '') || 'Student';
  const amountStr = Number(payment.amount).toFixed(2);
  const productInfo = payment.product_info || PRODUCT_INFO;
  const returnUrl = `${origin || env.backendUrl}/api/payment/easebuzz-return`;

  const base = {
    payment,
    txnid,
    amount: amountStr,
    productInfo,
    firstName,
    email: payment.email,
    phone: payment.mobile,
    returnUrl,
    udf1: payment.registration_id || '',
    // Round-tripped through Easebuzz unchanged and read back in
    // easebuzzReturn() - this bridge route is only ever opened by the
    // native app (the website posts to Easebuzz directly), so any
    // transaction that comes back tagged this way came from the app and
    // should hand the user back to the app instead of the website.
    udf2: 'app',
  };

  if (!env.easebuzz.configured || payment.gateway === 'mock') {
    return { ...base, easebuzzUrl: `${env.backendUrl}/api/payment/mock-checkout`, key: 'MOCK', hash: 'MOCK' };
  }

  const hash = forwardHash(
    { key: env.easebuzz.key, txnid, amount: amountStr, productinfo: productInfo, firstname: firstName, email: base.email, udf1: base.udf1, udf2: base.udf2 },
    env.easebuzz.salt
  );

  return { ...base, easebuzzUrl: env.easebuzz.payUrl, key: env.easebuzz.key, hash };
}

// ── Easebuzz return handler helpers ───────────────────────────────────────
function isTrustedReturn(params) {
  if (!env.easebuzz.configured) return true; // mock gateway
  return verifyResponseHash({ ...params, key: env.easebuzz.key }, env.easebuzz.salt);
}

async function getDetailsByTxnid(txnid) {
  const payment = await findPaymentByTxnid(txnid);
  if (!payment) throw new HttpError(404, 'Payment not found');
  const registration = await findByRegistrationId(payment.registration_id);
  return mapPayment(payment, registration);
}

async function getPaymentForRegistration(registrationId) {
  const payment = await latestPaymentForRegistration(registrationId);
  if (!payment) throw new HttpError(404, 'No payment found for this registration');
  const registration = await findByRegistrationId(registrationId);
  return mapPayment(payment, registration);
}

async function triggerConfirmationSms(registrationId) {
  const registration = await findByRegistrationId(registrationId);
  if (!registration) throw new HttpError(404, 'Registration not found');
  if (registration.payment_status !== 'SUCCESS') throw new HttpError(400, 'Payment not completed yet');
  await sendRegistrationSuccessSms(registration.mobile, {
    studentName: registration.full_name,
    registrationId: registration.registration_id,
    hallTicketNumber: registration.hall_ticket_number,
  });
  return { sent: true };
}

async function logFailure({ txnid, error, timestamp }) {
  await supabase.from('payment_failure_logs').insert({
    txnid: txnid || null,
    error: error || 'unknown',
    occurred_at: timestamp || new Date().toISOString(),
  });
}

module.exports = {
  createOrder,
  createCashPayment,
  createFreeOrphanPayment,
  settlePayment,
  getCheckoutFormData,
  isTrustedReturn,
  getDetailsByTxnid,
  getPaymentForRegistration,
  triggerConfirmationSms,
  logFailure,
  mapPayment,
  findPaymentByTxnid,
};
