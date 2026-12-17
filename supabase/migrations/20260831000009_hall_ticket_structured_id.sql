-- ═══════════════════════════════════════════════════════════════════════
-- Structured Hall Ticket ID: GLF/GTST/{STATE}/{YEAR}/{CLASS}/{DISTRICT}/{CENTER}/{SERIAL}
-- e.g. GLF/GTST/AP/26/6/ATP/07000/001
--
-- Registration IDs (gen_registration_id, 20260730000001_init.sql) are
-- untouched — only hall ticket generation changes. Hall ticket numbers
-- already issued in the old GLF26###### format are untouched too: the app
-- only ever calls the generator when a registration has no hall ticket
-- number yet (see paymentService.js / admin.routes.js), so this only
-- affects hall tickets issued from now on.
--
-- The serial segment must never reuse a deleted number and must never
-- collide when two registrations complete payment at the same instant, so
-- it can't be derived from COUNT(*) over registrations (that both reuses
-- numbers after deletes and races under concurrency). A dedicated counter
-- table, incremented with an atomic upsert, gives both guarantees: the
-- counter is independent of the registrations table so it survives row
-- deletion, and Postgres serializes concurrent upserts on the row lock so
-- two simultaneous callers can never read the same "next" value.
-- ═══════════════════════════════════════════════════════════════════════

create table if not exists hall_ticket_serial_counters (
  serial_key text primary key,
  last_serial int not null default 0
);

alter table hall_ticket_serial_counters enable row level security;
-- Same posture as every other table here: no policies, all access goes
-- through the backend with the service-role key.

create or replace function gen_hall_ticket_serial(p_key text) returns int
language sql volatile as $$
  insert into hall_ticket_serial_counters (serial_key, last_serial)
  values (p_key, 1)
  on conflict (serial_key) do update
    set last_serial = hall_ticket_serial_counters.last_serial + 1
  returning last_serial;
$$;
