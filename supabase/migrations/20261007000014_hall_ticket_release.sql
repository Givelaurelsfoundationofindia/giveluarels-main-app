-- Hall tickets remain hidden from students until an authenticated admin
-- releases them through the backend.
insert into settings (key, value, updated_at)
values (
  'hall_ticket_release',
  '{"released": false, "releasedAt": null, "releasedBy": null, "qrUrl": ""}'::jsonb,
  now()
)
on conflict (key) do nothing;
