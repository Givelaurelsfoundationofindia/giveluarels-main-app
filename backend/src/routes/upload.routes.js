const router = require('express').Router();
const crypto = require('crypto');
const { supabase, BUCKETS, getSignedUrl } = require('../config/supabase');
const { ok, fail } = require('../utils/respond');
const { photoUpload, documentUpload, isRecognizedFileSignature } = require('../middleware/upload');

async function uploadToBucket(bucket, file, folder) {
  if (!isRecognizedFileSignature(file.buffer)) {
    throw Object.assign(new Error('File content does not match a supported image/PDF format'), { status: 400, expose: true });
  }
  const ext = (file.originalname.match(/\.[a-zA-Z0-9]+$/) || ['.bin'])[0].toLowerCase();
  const path = `${folder}/${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file.buffer, {
    contentType: file.mimetype,
    upsert: false,
  });
  if (error) throw new Error(`storage upload failed: ${error.message}`);

  // study-materials is intentionally a public bucket (shareable PDFs) - a
  // permanent public URL is correct there. student-photos/student-documents
  // hold a child's photo and Aadhaar scan and are private buckets (see
  // supabase/migrations): hand back a short-lived signed URL for the
  // immediate upload preview. The registration save path re-derives the
  // bare object path from this and stores that instead, so nothing
  // permanent depends on this particular signed token.
  if (bucket === BUCKETS.materials) {
    return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  }
  return getSignedUrl(bucket, path, 3600);
}

// POST /api/upload/photo — multipart field "file"
// NOTE: the frontend expects `data` to be the URL STRING itself.
router.post('/photo', photoUpload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return fail(res, 'No file uploaded', 400);
    const url = await uploadToBucket(BUCKETS.photos, req.file, 'photos');
    return ok(res, url, 'Photo uploaded');
  } catch (e) { next(e); }
});

// POST /api/upload/aadhaar — multipart field "file"
router.post('/aadhaar', documentUpload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return fail(res, 'No file uploaded', 400);
    const url = await uploadToBucket(BUCKETS.documents, req.file, 'aadhaar');
    return ok(res, url, 'Aadhaar document uploaded');
  } catch (e) { next(e); }
});

// POST /api/upload/orphan-certificate — multipart field "file"
// BDM Portal only (see bdm/pages/BdmRegisterStudent.jsx) — same private
// documents bucket as Aadhaar, just its own folder.
router.post('/orphan-certificate', documentUpload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return fail(res, 'No file uploaded', 400);
    const url = await uploadToBucket(BUCKETS.documents, req.file, 'orphan-certificate');
    return ok(res, url, 'Orphan Certificate uploaded');
  } catch (e) { next(e); }
});

module.exports = { router, uploadToBucket };
