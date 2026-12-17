-- ═══════════════════════════════════════════════════════════════════════
-- GTST+ / Give Laurels Foundation — initial schema
-- ═══════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ── ID sequences ─────────────────────────────────────────────────────────
create sequence if not exists registration_id_seq start 100001;
create sequence if not exists hall_ticket_seq start 600001;

create or replace function gen_registration_id() returns text
language sql volatile as $$
  select 'GTST26' || lpad(nextval('registration_id_seq')::text, 6, '0');
$$;

create or replace function gen_hall_ticket_number() returns text
language sql volatile as $$
  select 'GLF26' || lpad(nextval('hall_ticket_seq')::text, 6, '0');
$$;

-- ── registrations ────────────────────────────────────────────────────────
create table if not exists registrations (
  id uuid primary key default gen_random_uuid(),
  registration_id text unique not null,
  aadhaar_number text unique not null,
  full_name text,
  gender text check (gender in ('Male', 'Female') or gender is null),
  dob date,
  student_class text check (student_class in ('6', '7', '8', '9') or student_class is null),
  parent_name text,
  mobile text,
  email text,
  referral_number text,
  school_type text,
  school_name text,
  school_address text,
  city_village text,
  state text,
  district text,
  pincode text,
  medium text default 'English',
  declaration boolean default false,
  terms_accepted boolean default false,
  mobile_verified boolean default false,
  photo_url text,
  aadhaar_url text,
  password_hash text,
  txnid text,
  amount numeric(10,2),
  payment_status text not null default 'PENDING',
  easepay_id text,
  hall_ticket_number text unique,
  step_completed_basic boolean not null default false,
  step_completed_documents boolean not null default false,
  step_completed_payment boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_registrations_mobile on registrations (mobile);
create index if not exists idx_registrations_payment_status on registrations (payment_status);
create index if not exists idx_registrations_state on registrations (state);
create index if not exists idx_registrations_created_at on registrations (created_at desc);

-- ── payments ─────────────────────────────────────────────────────────────
create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  txnid text unique not null,
  registration_id text not null references registrations (registration_id) on delete cascade,
  amount numeric(10,2) not null,
  email text,
  mobile text,
  student_name text,
  product_info text,
  status text not null default 'CREATED',
  gateway text not null default 'easebuzz',
  easepay_id text,
  raw_response jsonb,
  payment_date timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_payments_registration on payments (registration_id, created_at desc);
create index if not exists idx_payments_status on payments (status);

-- ── otp_requests ─────────────────────────────────────────────────────────
create table if not exists otp_requests (
  id uuid primary key default gen_random_uuid(),
  request_id text unique not null,
  mobile text not null,
  aadhaar_number text,
  otp_hash text not null,
  purpose text not null default 'signup',
  attempts int not null default 0,
  verified boolean not null default false,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_otp_requests_mobile on otp_requests (mobile, created_at desc);

-- ── admins ───────────────────────────────────────────────────────────────
create table if not exists admins (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text not null,
  full_name text,
  created_at timestamptz not null default now()
);

-- ── contact_messages ─────────────────────────────────────────────────────
create table if not exists contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text,
  message text not null,
  source text default 'website',
  status text not null default 'new' check (status in ('new', 'read', 'resolved')),
  created_at timestamptz not null default now()
);

-- ── study_materials ──────────────────────────────────────────────────────
create table if not exists study_materials (
  id uuid primary key default gen_random_uuid(),
  class_level text not null check (class_level in ('6', '7', '8', '9')),
  subject text not null,
  title text not null,
  description text,
  file_url text not null,
  file_size text,
  created_at timestamptz not null default now()
);

-- ── payment_failure_logs ─────────────────────────────────────────────────
create table if not exists payment_failure_logs (
  id uuid primary key default gen_random_uuid(),
  txnid text,
  error text,
  occurred_at timestamptz,
  created_at timestamptz not null default now()
);

-- ── settings (admin-editable site config) ────────────────────────────────
create table if not exists settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

insert into settings (key, value) values
  ('exam', '{"date": "2026-12-20", "mockExam1Date": "2026-10-11", "mockExam2Date": "2026-11-15", "time": "10:00 AM - 11:00 AM", "durationMinutes": 60, "totalQuestions": 120, "maxMarks": 120}'),
  ('registration', '{"opensOn": "2026-07-15", "closesOn": "2026-12-10", "open": true}'),
  ('fees', '{"government": 99, "private": 299}')
on conflict (key) do nothing;

-- ── Row Level Security ───────────────────────────────────────────────────
-- All access goes through the backend with the service-role key (bypasses
-- RLS). Enabling RLS with no policies blocks the anon key entirely.
alter table registrations enable row level security;
alter table payments enable row level security;
alter table otp_requests enable row level security;
alter table admins enable row level security;
alter table contact_messages enable row level security;
alter table study_materials enable row level security;
alter table payment_failure_logs enable row level security;
alter table settings enable row level security;

-- ── Storage buckets ──────────────────────────────────────────────────────
insert into storage.buckets (id, name, public)
values
  ('student-photos', 'student-photos', true),
  ('student-documents', 'student-documents', true),
  ('study-materials', 'study-materials', true)
on conflict (id) do nothing;
