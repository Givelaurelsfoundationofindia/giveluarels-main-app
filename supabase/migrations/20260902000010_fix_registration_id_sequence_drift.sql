-- registration_id_seq was restarted at 100001 by
-- 20260808000005_reset_registration_sequences.sql on the assumption that all
-- registration rows had been deleted. That assumption no longer held by the
-- time it ran (or new rows were written after) - the table still had rows
-- occupying much of the 100001-100221 range, so the sequence has been
-- issuing already-taken registration_ids ever since. Every insert that
-- landed on a taken id failed with a Postgres unique-violation on
-- registrations_registration_id_key, and the application layer mislabeled
-- every such failure as "Aadhaar number already registered" (see the fix in
-- registrationService.js) - even though the Aadhaar itself was never
-- actually a duplicate. This is why an admin searching the table for the
-- rejected Aadhaar number finds nothing: the real conflict was on
-- registration_id, not aadhaar_number.
--
-- Advance the sequence past the highest registration_id actually in use so
-- nextval() stops colliding with existing rows. setval(..., true) marks the
-- given value as already consumed, so the next nextval() call returns
-- max+1.
--
-- The numeric serial must be extracted by stripping the literal 'GTST26'
-- prefix, NOT by stripping all non-digit characters - the prefix itself
-- contains digits ('26', the year code), so a blanket non-digit strip
-- would wrongly fold that into the serial (e.g. 'GTST26100221' ->
-- '26100221' instead of '100221'), setting the sequence far too high and
-- producing malformed, oversized ids from gen_registration_id() (which does
-- 'GTST26' || lpad(nextval(...)::text, 6, '0') - lpad only pads a shorter
-- string, it does not truncate a longer one).
select setval(
  'registration_id_seq',
  (select coalesce(max(substring(registration_id from 7)::bigint), 100000) from registrations where registration_id ~ '^GTST26\d+$'),
  true
);
