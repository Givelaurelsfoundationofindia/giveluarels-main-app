-- ═══════════════════════════════════════════════════════════════════════
-- Hall Ticket ID format change:
--   was:  GLF/GTST/{STATE}/{YEAR}/{CLASS}/{DISTRICT}/{CENTER}/{SERIAL}
--         e.g. GLF/GTST/AP/26/6/CHI/07000/007
--   now:  GLF/GTST{STATE}{YEAR}{CLASS}{DISTRICT}{SERIAL}
--         e.g. GLF/GTSTAP266CHI07007
--
-- The per-(state,year,class,district) grouping is unchanged - the old
-- CENTER segment was a fixed constant ('07000') for every registration, so
-- dropping it from the key does not change which registrations share a
-- counter, only the printed id. What does change: the serial widens from 3
-- digits based at 1 (001, 002, ...) to 5 digits based at 7001 (07001,
-- 07002, ..., 07999, 08000, ...), per spec.
--
-- registration_id (gen_registration_id, 20260730000001_init.sql) is
-- untouched - only hall ticket generation changes.
-- ═══════════════════════════════════════════════════════════════════════

create or replace function gen_hall_ticket_serial(p_key text) returns int
language sql volatile as $$
  insert into hall_ticket_serial_counters (serial_key, last_serial)
  values (p_key, 7001)
  on conflict (serial_key) do update
    set last_serial = hall_ticket_serial_counters.last_serial + 1
  returning last_serial;
$$;

-- Every existing counter row was computed under the old key shape
-- ("...-07000", from when CENTER was part of the key) and the old base (1).
-- Clear them so the new key shape starts clean at the new base - the
-- one-time backfill (scripts/backfillHallTicketIds.js) then recomputes
-- every group from scratch via the real RPC, in registration order, so
-- backfilled and future-issued serials share one continuous, gap-free
-- count per group with no possibility of collision.
truncate table hall_ticket_serial_counters;
