// One-off: grant the "admin" role (app_metadata.role) to a Supabase Auth user.
// Usage: node scripts/grant-admin.js <email>
const { supabase } = require('../src/config/supabase');

async function main() {
  const email = (process.argv[2] || '').toLowerCase();
  if (!email) {
    console.error('Usage: node scripts/grant-admin.js <email>');
    process.exit(1);
  }

  let user = null;
  let page = 1;
  while (!user) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 100 });
    if (error) throw new Error(error.message);
    user = data.users.find((u) => (u.email || '').toLowerCase() === email);
    if (!user && data.users.length < 100) break;
    page += 1;
  }

  if (!user) {
    console.error(`No Supabase Auth user found with email ${email}`);
    process.exit(1);
  }

  const { error: updErr } = await supabase.auth.admin.updateUserById(user.id, {
    app_metadata: { ...user.app_metadata, role: 'admin' },
  });
  if (updErr) throw new Error(updErr.message);

  console.log(`✅ ${email} (${user.id}) now has app_metadata.role = "admin"`);
}

main().catch((e) => {
  console.error('Failed:', e.message);
  process.exit(1);
});
