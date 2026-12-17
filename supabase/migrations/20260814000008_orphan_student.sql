-- ═══════════════════════════════════════════════════════════════════════
-- BDM Portal — Orphan Student flow — additive only.
--
-- A BDM registering an orphan student uploads a fourth document (an Orphan
-- Certificate) instead of paying the exam fee. The backend enforces that
-- 'Orphan Student' is only ever a valid school_type value when the actor is
-- an authenticated BDM (see backend/src/utils/validate.js BDM_SCHOOL_TYPES /
-- registrationService.toDbFields) — the public self-registration form and
-- API never accept it, so this cannot be used to skip payment outside the
-- BDM-verified flow. No existing row is affected: the new column is
-- nullable and 'FREE' is only ever set by the new orphan-completion path.
-- ═══════════════════════════════════════════════════════════════════════

alter table registrations
  add column if not exists orphan_certificate_url text;

-- 'FREE' marks a BDM-completed Orphan Student registration — settled
-- automatically with no gateway and no cash collected (see
-- paymentService.createFreeOrphanPayment). Existing rows all default to
-- 'ONLINE' already; this widens the allowed set, it doesn't touch any data.
alter table registrations drop constraint if exists registrations_payment_method_check;
alter table registrations add constraint registrations_payment_method_check
  check (payment_method in ('ONLINE', 'CASH', 'FREE'));

-- get_admin_stats() (20260731000002, extended 20260812000006) gains one more
-- additive key — every existing key stays identical.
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
    'freeRegistrations', (select count(*) from registrations where payment_method = 'FREE' and payment_status = 'SUCCESS'),
    'totalBdms', (select count(*) from bdms),
    'activeBdms', (select count(*) from bdms where is_active)
  );
$$;

-- get_bdm_stats() (20260812000006) — same treatment, one additive key.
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
    'freeRegistrations', (
      select count(*) from registrations
      where registered_by_bdm_id = p_bdm_id and payment_method = 'FREE' and payment_status = 'SUCCESS'
    ),
    'pendingRegistrations', (
      select count(*) from registrations
      where registered_by_bdm_id = p_bdm_id and payment_status <> 'SUCCESS'
    )
  );
$$;
