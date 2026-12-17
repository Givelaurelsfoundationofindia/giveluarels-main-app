const multer = require('multer');

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
const DOC_TYPES = [...IMAGE_TYPES, 'application/pdf'];

const makeUploader = (allowed, maxMb) =>
  multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxMb * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (allowed.includes(file.mimetype)) return cb(null, true);
      cb(new Error(`Unsupported file type: ${file.mimetype}`));
    },
  });

// multer's fileFilter only sees the Content-Type header the client sent -
// trivially spoofable. Check the actual file bytes match a real signature
// for one of the types we claim to accept before it's stored and served
// back from a public URL under the org's own domain.
const SIGNATURES = [
  { mime: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
  { mime: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { mime: 'application/pdf', bytes: [0x25, 0x50, 0x44, 0x46] }, // "%PDF"
];

function isRecognizedFileSignature(buffer) {
  if (!buffer || buffer.length < 4) return false;
  const matchesBytes = (sig) => sig.bytes.every((b, i) => buffer[i] === b);
  if (SIGNATURES.some(matchesBytes)) return true;
  // WEBP: "RIFF"...."WEBP"
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return true;
  }
  return false;
}

// Note: Vercel serverless functions cap request bodies at ~4.5 MB, so the
// document limit stays at 4 MB to fail with a clear error instead of a 413.
module.exports = {
  photoUpload: makeUploader(IMAGE_TYPES, 2),
  documentUpload: makeUploader(DOC_TYPES, 4),
  materialUpload: makeUploader(DOC_TYPES, 50),
  isRecognizedFileSignature,
};
