const { supabase } = require('../config/supabase');
const { STATE_CODES, DISTRICT_CODES } = require('./districtCodes');

// Registration IDs / hall ticket numbers come from Postgres sequences via SQL
// functions (see supabase/migrations) so they are atomic across instances.

async function nextRegistrationId() {
  const { data, error } = await supabase.rpc('gen_registration_id');
  if (error) throw new Error(`gen_registration_id failed: ${error.message}`);
  return data; // e.g. GTST26100001
}

// ── Hall Ticket ID: GLF/GTST{STATE}{YEAR}{CLASS}{DISTRICT}{SERIAL} ──
// e.g. GLF/GTSTAP266CHI07007  (state=AP, year=26, class=6, district=CHI, serial=07007)
const HALL_TICKET_YEAR = '26';

function hallTicketStateCode(state) {
  const s = String(state || '').trim();
  return STATE_CODES[s] || s.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || 'XX';
}

function hallTicketDistrictCode(state, district) {
  const s = String(state || '').trim();
  const d = String(district || '').trim();
  const known = DISTRICT_CODES[s] && DISTRICT_CODES[s][d];
  if (known) return known;
  // Fallback for a state/district combo outside the known list (e.g. old
  // data entered before the current dropdown, or a manual admin edit).
  return d.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'XXX';
}

// ONE global serial shared by every student in the system, regardless of
// state/district/class/exam — see gen_hall_ticket_serial / the
// hall_ticket_global_seq Postgres sequence in supabase/migrations. A real
// sequence is atomic under concurrency (no row-lock contention, unlike a
// per-key counter table) and never reuses a value, even one freed by a
// deleted registration. There is exactly one counter for the whole system —
// it must never be parameterised by state/district/class/exam again.
async function nextHallTicketSerial() {
  const { data, error } = await supabase.rpc('gen_hall_ticket_serial');
  if (error) throw new Error(`gen_hall_ticket_serial failed: ${error.message}`);
  return data;
}

// registration: the registrations row (needs .state, .district, .student_class).
// Exposed separately from nextHallTicketNumber (below) so callers that need
// to format an id without consuming a real (global) serial — see the
// backfill script's dry run — can derive the same state/district/class
// codes a real call would use. These codes only affect the printed id, not
// how the serial is allocated (that's global, see nextHallTicketSerial).
function hallTicketFormatParts(registration) {
  const stateCode = hallTicketStateCode(registration.state);
  const districtCode = hallTicketDistrictCode(registration.state, registration.district);
  const studentClass = String(registration.student_class || '').trim() || 'X';
  return { stateCode, districtCode, studentClass };
}

function formatHallTicketId({ stateCode, districtCode, studentClass }, serial) {
  const serialStr = String(serial).padStart(5, '0');
  return `GLF/GTST${stateCode}${HALL_TICKET_YEAR}${studentClass}${districtCode}${serialStr}`;
}

async function nextHallTicketNumber(registration) {
  const parts = hallTicketFormatParts(registration);
  const serial = await nextHallTicketSerial();
  return formatHallTicketId(parts, serial);
}

async function nextBdmCode() {
  const { data, error } = await supabase.rpc('gen_bdm_code');
  if (error) throw new Error(`gen_bdm_code failed: ${error.message}`);
  return data; // e.g. BDM001
}

// Transaction id, matches the legacy GTST+base36 style the frontend's utils used.
function newTxnId() {
  const time = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `GTST${time}${rand}`;
}

function newRequestId() {
  return `OTP${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

module.exports = {
  nextRegistrationId, nextHallTicketNumber, nextBdmCode, newTxnId, newRequestId,
  hallTicketFormatParts, formatHallTicketId,
};
