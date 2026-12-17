const { createClient } = require('@supabase/supabase-js');
const env = require('./env');

const supabase = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const BUCKETS = {
  photos: 'student-photos',
  documents: 'student-documents',
  materials: 'study-materials',
};

// student-photos and student-documents hold a child's photo and Aadhaar card
// scan - they must be private buckets (see supabase/migrations). We store a
// bucket-relative path and mint a short-lived signed URL on every read
// instead of a permanent public link.
async function getSignedUrl(bucket, path, expiresIn = 3600) {
  if (!path) return null;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresIn);
  if (error) return null;
  return data.signedUrl;
}

// Recovers the bucket-relative object path from either a legacy public URL
// or a previously-issued signed URL for one of our buckets. Values already
// stored as a bare path (the format written going forward) pass through
// unchanged. This lets rows written before buckets went private keep
// resolving correctly with no data migration needed.
function extractStoragePath(bucket, value) {
  if (!value) return value;
  const v = String(value);
  if (!/^https?:\/\//i.test(v)) return v;
  const m = v.match(new RegExp(`/storage/v1/object/(?:public|sign)/${bucket}/([^?]+)`));
  return m ? decodeURIComponent(m[1]) : v;
}

async function resolveMediaUrl(bucket, storedValue, expiresIn = 3600) {
  const path = extractStoragePath(bucket, storedValue);
  return getSignedUrl(bucket, path, expiresIn);
}

module.exports = { supabase, BUCKETS, getSignedUrl, extractStoragePath, resolveMediaUrl };
