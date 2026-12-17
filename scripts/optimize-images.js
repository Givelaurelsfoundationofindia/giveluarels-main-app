// Batch image optimizer: shrinks every image in frontend/public AND
// frontend/public/images IN PLACE (same filename & format, so no code
// references change).
//  - Resizes anything wider than MAX_WIDTH
//  - PNGs -> palette-quantized PNG; JPEGs -> mozjpeg
//  - Originals are backed up to frontend/images-original/ (git-ignored)
//  - Skips files that are already small or would not shrink
// Usage: node scripts/optimize-images.js
//
// NOTE: originally this only scanned frontend/public/images/, but that
// folder holds just one file - virtually every page image (hero banners,
// state-award graphics, ISO certificates, etc.) actually lives directly in
// frontend/public/ as top-level files, several of them 1.5-2.3MB PNGs. Added
// that directory as a second, non-recursive scan target (skips subfolders
// so it doesn't also walk into unrelated static assets like PDFs/build output).
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const IMG_DIRS = [
  path.join(__dirname, '..', 'frontend', 'public'),
  path.join(__dirname, '..', 'frontend', 'public', 'images'),
];
const BACKUP_DIR = path.join(__dirname, '..', 'frontend', 'images-original');
const MAX_WIDTH = 1920;
const SKIP_BELOW_BYTES = 60 * 1024; // small files are fine as-is

async function optimizeFile(imgDir, file) {
  const full = path.join(imgDir, file);
  const stat = fs.statSync(full);
  if (stat.size < SKIP_BELOW_BYTES) return { file, skipped: 'small', before: stat.size, after: stat.size };

  const ext = path.extname(file).toLowerCase();
  if (!['.png', '.jpg', '.jpeg'].includes(ext)) return { file, skipped: 'type', before: stat.size, after: stat.size };

  const input = fs.readFileSync(full);
  let img = sharp(input, { failOn: 'none' });
  const meta = await img.metadata();
  if (meta.width > MAX_WIDTH) img = img.resize({ width: MAX_WIDTH, withoutEnlargement: true });

  let out;
  if (ext === '.png') {
    out = await img.png({ palette: true, quality: 82, compressionLevel: 9, effort: 8 }).toBuffer();
  } else {
    out = await img.jpeg({ quality: 78, mozjpeg: true }).toBuffer();
  }

  if (out.length >= stat.size * 0.95) return { file, skipped: 'nogain', before: stat.size, after: stat.size };

  // Backups are namespaced by source dir so a file in public/ and one with
  // the same name in public/images/ (none today, but don't assume) can't
  // clobber each other's backup.
  const backupSubdir = path.join(BACKUP_DIR, path.basename(imgDir) === 'public' ? '.' : path.basename(imgDir));
  fs.mkdirSync(backupSubdir, { recursive: true });
  const backupPath = path.join(backupSubdir, file);
  if (!fs.existsSync(backupPath)) fs.copyFileSync(full, backupPath);
  fs.writeFileSync(full, out);
  return { file, before: stat.size, after: out.length };
}

async function main() {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  let before = 0, after = 0, changed = 0, total = 0;
  for (const imgDir of IMG_DIRS) {
    if (!fs.existsSync(imgDir)) continue;
    const files = fs.readdirSync(imgDir).filter((f) => fs.statSync(path.join(imgDir, f)).isFile());
    total += files.length;
    for (const file of files) {
      try {
        const r = await optimizeFile(imgDir, file);
        before += r.before;
        after += r.after;
        if (!r.skipped) {
          changed++;
          console.log(`  ${path.relative(path.join(__dirname, '..'), imgDir)}/${file}: ${(r.before / 1048576).toFixed(2)}MB -> ${(r.after / 1048576).toFixed(2)}MB`);
        }
      } catch (e) {
        console.error(`  !! ${imgDir}/${file}: ${e.message}`);
      }
    }
  }
  console.log(`\n${changed}/${total} files optimized`);
  console.log(`Total: ${(before / 1048576).toFixed(1)}MB -> ${(after / 1048576).toFixed(1)}MB (${Math.round((1 - after / before) * 100)}% smaller)`);
  console.log(`Originals backed up in frontend/images-original/`);
}

main();
