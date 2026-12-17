-- ═══════════════════════════════════════════════════════════════════════
-- Scale support: aggregate admin stats in the database (handles lakhs of
-- rows without shipping them to the app server) + supporting indexes.
-- ═══════════════════════════════════════════════════════════════════════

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
    )
  );
$$;

-- Extra indexes for high-volume lookups
create index if not exists idx_registrations_hall_ticket on registrations (hall_ticket_number);
create index if not exists idx_registrations_class on registrations (student_class);
create index if not exists idx_registrations_school_type on registrations (school_type);
create index if not exists idx_payments_easepay on payments (easepay_id);
create index if not exists idx_contact_messages_status on contact_messages (status, created_at desc);
create index if not exists idx_otp_requests_expires on otp_requests (expires_at);

-- Housekeeping: purge expired OTP rows (call ad hoc or via pg_cron if enabled)
create or replace function purge_expired_otps() returns bigint
language sql volatile as $$
  with deleted as (
    delete from otp_requests where expires_at < now() - interval '1 day' returning 1
  ) select count(*) from deleted;
$$;
