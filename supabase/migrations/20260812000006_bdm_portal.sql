-- ═══════════════════════════════════════════════════════════════════════
-- BDM (Business Development Manager) Portal — additive only.
--
-- Adds a `bdms` table (same shape/pattern as `admins`: email + bcrypt
-- password_hash + a JWT role of its own) and 3 nullable columns on
-- `registrations` so a BDM-created registration is stored in the exact
-- same table a student's self-registration uses — no new registration
-- data structure, no data migration needed for existing rows (they all
-- default to registered_by_role = 'STUDENT', payment_method = 'ONLINE').
-- ═══════════════════════════════════════════════════════════════════════

-- Human-friendly BDM display id (BDM001, BDM002, …) — same pattern as
-- gen_registration_id()/gen_hall_ticket_number() in the init migration:
-- one atomic Postgres sequence, one generator function, so codes never
-- collide even if two admins create a BDM account at the same instant.
create sequence if not exists bdm_code_seq start 1;

create or replace function gen_bdm_code() returns text
language sql volatile as $$
  select 'BDM' || lpad(nextval('bdm_code_seq')::text, 3, '0');
$$;

-- ── bdms ─────────────────────────────────────────────────────────────────
create table if not exists bdms (
  id uuid primary key default gen_random_uuid(),
  bdm_code text unique not null,
  email text unique not null,
  password_hash text not null,
  full_name text not null,
  phone text,
  -- Admin-controlled only. The BDM's own login/session must never be able
  -- to flip this — every route that checks it re-reads it from this table,
  -- never from the JWT (see requireBdm / cash registration routes).
  cash_payment_enabled boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bdms_active on bdms (is_active);

alter table bdms enable row level security;
-- Same posture as every other table here: no policies, all access goes
-- through the backend with the service-role key.

-- ── registrations: who registered this student ─────────────────────────
alter table registrations
  add column if not exists registered_by_role text not null default 'STUDENT'
    check (registered_by_role in ('STUDENT', 'BDM')),
  add column if not exists registered_by_bdm_id uuid references bdms (id),
  add column if not exists payment_method text not null default 'ONLINE'
    check (payment_method in ('ONLINE', 'CASH'));

create index if not exists idx_registrations_registered_by_bdm on registrations (registered_by_bdm_id);
create index if not exists idx_registrations_registered_by_role on registrations (registered_by_role);

-- A BDM-created row must actually carry a bdm id, and a normal student row
-- must not carry one it has no business having.
alter table registrations drop constraint if exists chk_registrations_bdm_consistency;
alter table registrations add constraint chk_registrations_bdm_consistency
  check (
    (registered_by_role = 'BDM' and registered_by_bdm_id is not null)
    or (registered_by_role = 'STUDENT' and registered_by_bdm_id is null)
  );

-- get_admin_stats() (20260731000002) is extended, not replaced, with a BDM
-- breakdown — additive keys only, every existing key stays identical so
-- the current AdminOverview.jsx keeps working unchanged.
create or replace function get_admin_stats() returns jsonb
language sql stable as $$
  select jsonb_build_object(
    'totalRegistrations', (select count(*) from registrations),
    'paidRegistrations', (select count(*) from registrations where payment_status = 'SUCCESS'),
    'pendingRegistrations', (select count(*) from registrations where payment_status <> 'SUCCESS'),
    'totalRevenue', coalesce((select sum(amount) from payments where status = 'SUCCESS'), 0),
    'totalPayments', (select count(*) from payments),
    'successfulPayments', (select count(*) from payments where status = 'SUCCESS'),
    'failedPayments', (select count(*) from payments where status = 'FAILED'),
    'newMessages', (select count(*) from contact_messages where status = 'new'),
    'byState', coalesce((
      select jsonb_object_agg(coalesce(state, 'Unknown'), cnt)
      from (select state, count(*) cnt from registrations group by state) s
    ), '{}'::jsonb),
    'byClass', coalesce((
      select jsonb_object_agg(coalesce(student_class, 'Unknown'), cnt)
      from (select student_class, count(*) cnt from registrations group by student_class) c
    ), '{}'::jsonb),
    'bySchoolType', coalesce((
      select jsonb_object_agg(coalesce(school_type, 'Unknown'), cnt)
      from (select school_type, count(*) cnt from registrations group by school_type) t
    ), '{}'::jsonb),
    'last7Days', (
      select jsonb_agg(jsonb_build_object(
        'date', to_char(d, 'YYYY-MM-DD'),
        'registrations', coalesce(r.cnt, 0),
        'payments', coalesce(p.cnt, 0)
      ) order by d)
      from generate_series(current_date - 6, current_date, interval '1 day') d
      left join (
        select created_at::date dt, count(*) cnt from registrations
        where created_at >= current_date - 6 group by 1
      ) r on r.dt = d
      left join (
        select coalesce(payment_date, created_at)::date dt, count(*) cnt from payments
        where status = 'SUCCESS' and coalesce(payment_date, created_at) >= current_date - 6 group by 1
      ) p on p.dt = d
    ),
    'bdmRegistrations', (select count(*) from registrations where registered_by_role = 'BDM'),
    'studentRegistrations', (select count(*) from registrations where registered_by_role = 'STUDENT'),
    'cashRegistrations', (select count(*) from registrations where payment_method = 'CASH' and payment_status = 'SUCCESS'),
    'onlineRegistrations', (select count(*) from registrations where payment_method = 'ONLINE' and payment_status = 'SUCCESS'),
    'totalBdms', (select count(*) from bdms),
    'activeBdms', (select count(*) from bdms where is_active)
  );
$$;

-- Per-BDM dashboard stats — one round trip instead of shipping every row
-- for that BDM to the app server to count client-side.
create or replace function get_bdm_stats(p_bdm_id uuid) returns jsonb
language sql stable as $$
  select jsonb_build_object(
    'totalRegistrations', (select count(*) from registrations where registered_by_bdm_id = p_bdm_id),
    'onlineRegistrations', (
      select count(*) from registrations
      where registered_by_bdm_id = p_bdm_id and payment_method = 'ONLINE' and payment_status = 'SUCCESS'
    ),
    'cashRegistrations', (
      select count(*) from registrations
      where registered_by_bdm_id = p_bdm_id and payment_method = 'CASH' and payment_status = 'SUCCESS'
    ),
    'pendingRegistrations', (
      select count(*) from registrations
      where registered_by_bdm_id = p_bdm_id and payment_status <> 'SUCCESS'
    )
  );
$$;
