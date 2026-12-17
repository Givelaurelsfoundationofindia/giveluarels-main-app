const bcrypt = require('bcryptjs');
const { supabase } = require('../config/supabase');
const { newRequestId } = require('../utils/ids');
const { sendOtpSms } = require('../providers/smsProvider');
const env = require('../config/env');
const { HttpError } = require('../middleware/errorHandler');

const OTP_TTL_MINUTES = 5;
const MAX_ATTEMPTS = 5;

function generateOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function createOtp({ mobile, aadhaarNumber = null, purpose = 'signup' }) {
  const otp = generateOtp();
  const requestId = newRequestId();
  const otpHash = await bcrypt.hash(otp, 8);
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000).toISOString();

  const { error } = await supabase.from('otp_requests').insert({
    request_id: requestId,
    mobile,
    aadhaar_number: aadhaarNumber,
    otp_hash: otpHash,
    purpose,
    expires_at: expiresAt,
  });
  if (error) throw new Error(`otp insert failed: ${error.message}`);

  await sendOtpSms(mobile, otp, purpose);

  return {
    requestId,
    expiresIn: OTP_TTL_MINUTES * 60,
    // Surfaced in the response message only when SMS is mocked (no MSG91 keys yet)
    devOtp: env.msg91.configured ? null : otp,
  };
}

async function verifyOtp({ requestId, otp }) {
  if (!requestId || !otp) throw new HttpError(400, 'requestId and otp are required');

  const { data: row, error } = await supabase
    .from('otp_requests')
    .select('*')
    .eq('request_id', requestId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!row) throw new HttpError(400, 'Invalid or expired OTP request');
  if (row.verified) return { mobile: row.mobile, aadhaarNumber: row.aadhaar_number };
  if (new Date(row.expires_at) < new Date()) throw new HttpError(400, 'OTP expired. Please request a new one.');
  if (row.attempts >= MAX_ATTEMPTS) throw new HttpError(429, 'Too many attempts. Please request a new OTP.');

  await supabase.from('otp_requests').update({ attempts: row.attempts + 1 }).eq('request_id', requestId);

  // In mock mode (no MSG91 keys) the universal dev code 000000 is also accepted.
  const devBypass = !env.msg91.configured && String(otp) === '000000';
  const match = devBypass || (await bcrypt.compare(String(otp), row.otp_hash));
  if (!match) throw new HttpError(400, 'Incorrect OTP. Please try again.');

  await supabase.from('otp_requests').update({ verified: true }).eq('request_id', requestId);
  return { mobile: row.mobile, aadhaarNumber: row.aadhaar_number };
}

async function resendOtp(requestId) {
  const { data: row } = await supabase
    .from('otp_requests')
    .select('*')
    .eq('request_id', requestId)
    .maybeSingle();
  if (!row) throw new HttpError(400, 'Unknown OTP request — please start again');
  return createOtp({ mobile: row.mobile, aadhaarNumber: row.aadhaar_number, purpose: row.purpose });
}

module.exports = { createOtp, verifyOtp, resendOtp };
