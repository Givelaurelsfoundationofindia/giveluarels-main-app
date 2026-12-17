-- ═══════════════════════════════════════════════════════════════════════
-- OPTIONAL performance index for the BDM Portal's "Pending Registrations"
-- list (GET /api/bdm/registrations/pending — bdmService.listPendingRegistrations).
--
-- Not required for correctness: the query it speeds up already works today
-- using the two separate indexes created in 20260812000006_bdm_portal.sql
-- (idx_registrations_registered_by_bdm, idx_registrations_payment_status).
-- This just gives Postgres one combined, BDM-scoped index instead of having
-- to intersect two, which matters once registrations reach real volume.
--
-- Per instructions: this migration is NOT applied automatically. Apply it
-- yourself (Supabase Dashboard SQL Editor, or `supabase db push`) whenever
-- you're ready — it is purely additive (CREATE INDEX) and does not touch
-- any existing data or column.
-- ═══════════════════════════════════════════════════════════════════════

create index if not exists idx_registrations_bdm_pending
  on registrations (registered_by_bdm_id, updated_at desc)
  where registered_by_role = 'BDM' and payment_status <> 'SUCCESS';
