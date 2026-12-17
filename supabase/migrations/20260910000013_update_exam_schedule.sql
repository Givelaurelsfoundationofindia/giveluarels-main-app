-- Update the existing installation to the 2026 exam schedule.
insert into settings (key, value, updated_at) values
  ('exam', '{"date": "2026-12-20", "mockExam1Date": "2026-10-11", "mockExam2Date": "2026-11-15", "time": "10:00 AM - 11:00 AM", "durationMinutes": 60, "totalQuestions": 120, "maxMarks": 120}', now()),
  ('registration', '{"opensOn": "2026-07-15", "closesOn": "2026-12-10", "open": true}', now())
on conflict (key) do update set value = excluded.value, updated_at = excluded.updated_at;