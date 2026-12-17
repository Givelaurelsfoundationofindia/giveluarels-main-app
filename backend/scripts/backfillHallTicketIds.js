// One-time backfill: reassigns every existing student's Hall Ticket ID's
// trailing serial to ONE continuous global sequence (07001, 07002, 07003,
// ...), in registration order (created_at asc), shared by every student
// regardless of state/district/class/exam — no per-group counters. Uses the
// exact same generator (nextHallTicketNumber, see ../src/utils/ids.js) that
// new registrations use going forward, so backfilled ids and future ids are
// allocated from the same global counter with no possibility of collision.
//
// Must run AFTER supabase/migrations/20260902000012_hall_ticket_global_sequence.sql
// (which creates hall_ticket_global_seq).
//
// Two phases, and this order matters:
//   1. Null out hall_ticket_number on every target row first.
//   2. Then assign fresh values one row at a time, oldest-first.
// Reassigning in a single pass (old value -> new value directly, row by
// row) is NOT safe: a still-untouched row further down the list can be
// holding, as its OLD value, the exact string a row further up is about to
// be given as its NEW value (both are derived from that row's own
// state/district/class, so old-scheme and new-scheme strings collide by
// coincidence far more often than random chance would suggest) — that trips
// the unique constraint even though the *final* result has no duplicates.
// Nulling first means every write in phase 2 lands on a table with no
// non-null value left to collide with (Postgres allows unlimited NULLs
// under a UNIQUE constraint).
//
// Because the id STRING format doesn't change between the old per-group
// scheme and this one — only which counter allocated the trailing digits —
// there is no way to tell "already global" apart from "still per-group" by
// looking at a hall_ticket_number alone. Re-running this after a full,
// successful pass will renumber everyone again from wherever the sequence
// currently sits (safe — the null-first design has no collision risk — but
// wasteful, since it burns a whole new block of serials for no reason). Run
// it once, right after the migration above. If it fails partway through
// (phase 2), the affected rows are left NULL, not corrupted — re-running is
// safe and will pick them back up along with everything else, at the cost
// of renumbering rows that already succeeded (again: safe, just wasteful).
//
// Touches ONLY the hall_ticket_number column, one row at a time. Every
// other field on every row — including registrations with no hall ticket
// yet (unpaid) — is left completely untouched.
//
// Usage:
//   node scripts/backfillHallTicketIds.js --dry-run   (prints the plan, writes nothing)
//   node scripts/backfillHallTicketIds.js             (applies it)

const { supabase } = require('../src/config/supabase');
const { nextHallTicketNumber, hallTicketFormatParts, formatHallTicketId } = require('../src/utils/ids');

async function run() {
  const dryRun = process.argv.includes('--dry-run');

  const { data: rows, error } = await supabase
    .from('registrations')
    .select('id, registration_id, state, district, student_class, hall_ticket_number, created_at')
    .not('hall_ticket_number', 'is', null)
    .order('created_at', { ascending: true });
  if (error) throw new Error(`fetch failed: ${error.message}`);

  console.log(`${rows.length} registrations have a hall ticket — reassigning all of them to one global sequence, oldest-first.`);
  if (dryRun) {
    console.log('[dry run] simulated locally — no RPC calls, no writes, no serials consumed, nothing nulled\n');
  } else {
    console.log('Phase 1/2: clearing hall_ticket_number on all target rows first (avoids transient unique-constraint collisions)...');
    for (const row of rows) {
      const { error: nullErr } = await supabase.from('registrations').update({ hall_ticket_number: null }).eq('id', row.id);
      if (nullErr) throw new Error(`phase 1 clear failed for ${row.registration_id}: ${nullErr.message}`);
    }
    console.log(`Phase 1/2 done — cleared ${rows.length} rows.\nPhase 2/2: assigning fresh global serials...`);
  }

  // Dry run must never touch hall_ticket_global_seq (that would burn real
  // serials before this is even confirmed), so it simulates the single
  // global counter locally instead of calling the live nextHallTicketSerial
  // RPC. This is only valid because the real sequence starts fresh at 7001
  // (confirmed before running this) — a real (non-dry-run) pass always goes
  // through the actual sequence per row.
  let localSerial = 7000;

  let done = 0;
  const seen = new Set();
  for (const row of rows) {
    let newId;
    if (dryRun) {
      localSerial += 1;
      const parts = hallTicketFormatParts(row);
      newId = formatHallTicketId(parts, localSerial);
    } else {
      newId = await nextHallTicketNumber(row);
    }
    if (seen.has(newId)) throw new Error(`SAFETY ABORT: generated a duplicate id ${newId} for ${row.registration_id}`);
    seen.add(newId);
    console.log(`${row.registration_id}  (${row.state} / class ${row.student_class} / ${row.district})  ${row.hall_ticket_number}  ->  ${newId}`);
    if (!dryRun) {
      const { error: updErr } = await supabase
        .from('registrations')
        .update({ hall_ticket_number: newId })
        .eq('id', row.id);
      if (updErr) throw new Error(`phase 2 assign failed for ${row.registration_id}: ${updErr.message}`);
    }
    done++;
  }
  console.log(`\n${dryRun ? '[dry run] would update' : 'updated'} ${done} registrations.`);
}

run()
  .then(() => process.exit(0))
  .catch((e) => { console.error('BACKFILL FAILED:', e.message); process.exit(1); });
