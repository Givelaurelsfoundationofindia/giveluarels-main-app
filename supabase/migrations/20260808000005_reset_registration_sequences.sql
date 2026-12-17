-- All student registration data was deleted, but registration_id_seq and
-- hall_ticket_seq (see 20260730000001_init.sql) are independent Postgres
-- sequences that don't reset on their own - new rows kept continuing from
-- the old high-water mark. Restart both at their original starting values
-- (matching gen_registration_id()/gen_hall_ticket_number()'s own defaults)
-- so the next registration/hall ticket issued is the first one in the
-- existing GTST26###### / GLF26###### format again.
alter sequence if exists registration_id_seq restart with 100001;
alter sequence if exists hall_ticket_seq restart with 600001;
