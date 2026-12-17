-- ═══════════════════════════════════════════════════════════════════════
-- Hall Ticket serial must be ONE continuous global sequence shared by every
-- student in the system, regardless of state/district/class/exam - NOT a
-- separate counter per (state,year,class,district) group, which is what
-- 20260902000011_hall_ticket_flat_id_format.sql set up (gen_hall_ticket_serial(p_key),
-- backed by the hall_ticket_serial_counters table, one counter row per
-- group). That per-group design is now the root cause being fixed: it must
-- be replaced outright, not layered on top of.
--
-- Fix: a single real Postgres sequence, shared by every caller. Sequences
-- are inherently atomic under concurrency (no row-lock contention like the
-- old upsert-per-key table had) and never hand out the same value twice,
-- even across deleted rows or crashed transactions.
--
-- Other components of the id (the GLF/GTST prefix, state/year/class/district
-- codes) are unchanged - only how the trailing 5-digit serial is allocated
-- changes.
-- ═══════════════════════════════════════════════════════════════════════

-- Old per-key function signature - drop before recreating with no
-- parameters (a different argument list would create an overload instead
-- of replacing it).
drop function if exists gen_hall_ticket_serial(text);

create sequence if not exists hall_ticket_global_seq start 7001;

create function gen_hall_ticket_serial() returns int
language sql volatile as $$
  select nextval('hall_ticket_global_seq')::int;
$$;

-- Fully superseded by the sequence above - drop it so no per-group state
-- is left behind that could be mistaken for still being authoritative.
drop table if exists hall_ticket_serial_counters;
