-- Keep a stable mock-test Hall Ticket number in the registrations database
-- without changing the separately issued official Hall Ticket number.
alter table registrations
  add column if not exists mock_hall_ticket_number text
  generated always as ('MOCK-' || registration_id) stored;
