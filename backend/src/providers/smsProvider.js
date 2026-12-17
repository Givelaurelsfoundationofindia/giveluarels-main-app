const axios = require('axios');
const env = require('../config/env');

// MSG91 adapter with a development fallback.
// SMS_FORCE_MOCK=true (or missing keys) prints every SMS/OTP to the server
// console instead of sending — the rest of the system behaves identically.

// MSG91 responds HTTP 200 even on refusals (bad template, no balance, DLT
// mismatch) — the actual outcome is in the body's `type` field.
function assertMsg91Success(data, context) {
  console.log(`[sms] MSG91 ${context} response:`, JSON.stringify(data));
  if (data && String(data.type).toLowerCase() === 'success') return;
  const reason = (data && (data.message || data.msg)) || 'unknown MSG91 error';
  const err = new Error(`SMS could not be sent (${reason})`);
  err.status = 502;
  err.expose = true;
  throw err;
}

// OTP via the MSG91 Flow API. The client's DLT-approved templates are
// SMS-type templates (OTP placeholder = ##var1##), which the separate
// OTP-product API rejects with "Invalid Template" — so OTPs go through
// the same Flow endpoint as every other SMS. Verification stays local
// (we store a bcrypt hash of the OTP in otp_requests).
async function sendOtpSms(mobile, otp, purpose = 'signup') {
  if (!env.msg91.configured) {
    console.log(`[sms:MOCK] OTP for ${mobile} (${purpose}): ${otp}`);
    return { mocked: true };
  }
  // forgot-password has its own DLT-approved template; everything else uses
  // the registration OTP template.
  const templateId =
    purpose === 'forgot-password' && env.msg91.resetTemplateId
      ? env.msg91.resetTemplateId
      : env.msg91.templateId;
  return sendTemplateSms(templateId, mobile, { var1: String(otp) });
}

// Template SMS via MSG91 v5 Flow API. `vars` are passed as recipient
// variables — MSG91 matches them to the ##placeholders## in the template.
async function sendTemplateSms(templateId, mobile, vars = {}) {
  if (!env.msg91.configured || !templateId) {
    console.log(`[sms:MOCK] template ${templateId || '(none)'} to ${mobile}:`, JSON.stringify(vars));
    return { mocked: true };
  }
  const res = await axios.post(
    'https://control.msg91.com/api/v5/flow/',
    {
      template_id: templateId,
      short_url: '0',
      recipients: [{ mobiles: `91${mobile}`, ...vars }],
    },
    { headers: { authkey: env.msg91.authKey, 'Content-Type': 'application/json' } }
  );
  assertMsg91Success(res.data, `flow ${templateId}`);
  return res.data;
}

// Registration-success confirmation. The client's DLT template
// (Registeration_Successful) is fixed text with no variable slots.
async function sendRegistrationSuccessSms(mobile, _details = {}) {
  try {
    return await sendTemplateSms(env.msg91.regSuccessTemplateId, mobile, {});
  } catch (e) {
    console.error(`[sms] registration-success SMS to ${mobile} failed:`, e.response?.data || e.message);
    return { error: true };
  }
}

// Generic fallback (console in mock mode; routed through the registration
// template otherwise, since free-text SMS requires a DLT template in India).
async function sendSms(mobile, message) {
  if (!env.msg91.configured) {
    console.log(`[sms:MOCK] SMS to ${mobile}: ${message}`);
    return { mocked: true };
  }
  return sendTemplateSms(env.msg91.regSuccessTemplateId || env.msg91.templateId, mobile, { message, var1: message });
}

module.exports = { sendOtpSms, sendSms, sendTemplateSms, sendRegistrationSuccessSms };
