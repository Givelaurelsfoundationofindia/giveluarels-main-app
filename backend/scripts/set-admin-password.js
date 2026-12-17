// One-off: set/reset the password for an account in the `admins` table.
// Uses the exact same bcrypt scheme admin.routes.js already hashes with
// (cost factor 10) - no separate auth mechanism.
// Usage: node scripts/set-admin-password.js <email> <newPassword>
const bcrypt = require('bcryptjs');
const { supabase } = require('../src/config/supabase');

async function main() {
  const email = (process.argv[2] || '').trim().toLowerCase();
  const newPassword = process.argv[3] || '';
  if (!email || !newPassword) {
    console.error('Usage: node scripts/set-admin-password.js <email> <newPassword>');
    process.exit(1);
  }
  if (newPassword.length < 8) {
    console.error('Password must be at least 8 characters (same rule admin.routes.js enforces on creation).');
    process.exit(1);
  }

  const { data: admin, error: findErr } = await supabase.from('admins').select('id, email').eq('email', email).maybeSingle();
  if (findErr) throw new Error(findErr.message);
  if (!admin) {
    console.error(`No admin account found with email ${email}`);
    process.exit(1);
  }

  const hash = await bcrypt.hash(newPassword, 10);
  const { error: updErr } = await supabase.from('admins').update({ password_hash: hash }).eq('id', admin.id);
  if (updErr) throw new Error(updErr.message);

  console.log(`✅ Password updated for ${admin.email}`);
}

main().catch((e) => {
  console.error('Failed:', e.message);
  process.exit(1);
});
