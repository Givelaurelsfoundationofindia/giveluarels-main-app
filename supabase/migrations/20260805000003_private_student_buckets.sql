-- ── Make student-photos and student-documents private ─────────────────────
-- These buckets hold a child's photo and Aadhaar card scan. They were
-- created with public=true, so any object was downloadable by anyone who
-- had (or could guess/enumerate) the object path - no auth, no expiry.
--
-- The backend now serves these via short-lived signed URLs generated on
-- every read (see backend/src/config/supabase.js: getSignedUrl /
-- resolveMediaUrl), so no application change is needed beyond this bucket
-- flag - the service-role key the backend already uses bypasses RLS and can
-- still read/write/sign regardless of the public flag.
--
-- study-materials stays public - it's intentionally shareable content
-- (exam prep PDFs), not personal data.

update storage.buckets set public = false where id in ('student-photos', 'student-documents');
