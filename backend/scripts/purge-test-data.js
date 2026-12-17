// One-off: wipe all student/test data for a clean production start.
// Keeps: admins, settings, study_materials rows added intentionally.
// Usage: node scripts/purge-test-data.js --yes
const { supabase, BUCKETS } = require('../src/config/supabase');

async function purgeTable(table) {
  const { error, count } = await supabase.from(table).delete({ count: 'exact' }).not('id', 'is', null);
  if (error) throw new Error(`${table}: ${error.message}`);
  console.log(`  ${table}: ${count ?? 0} rows deleted`);
}

async function purgeBucket(bucket) {
  let total = 0;
  const folders = [''];
  while (folders.length) {
    const folder = folders.pop();
    const { data, error } = await supabase.storage.from(bucket).list(folder, { limit: 1000 });
    if (error) throw new Error(`${bucket}: ${error.message}`);
    const files = [];
    for (const item of data || []) {
      const path = folder ? `${folder}/${item.name}` : item.name;
      if (item.id === null) folders.push(path); // subfolder
      else files.push(path);
    }
    if (files.length) {
      const { error: rmErr } = await supabase.storage.from(bucket).remove(files);
      if (rmErr) throw new Error(`${bucket} remove: ${rmErr.message}`);
      total += files.length;
    }
  }
  console.log(`  storage/${bucket}: ${total} files deleted`);
}

async function main() {
  if (!process.argv.includes('--yes')) {
    console.error('Refusing to run without --yes (this deletes ALL registrations/payments).');
    process.exit(1);
  }
  console.log('Purging test data…');
  // payments references registrations -> delete payments first
  await purgeTable('payments');
  await purgeTable('registrations');
  await purgeTable('otp_requests');
  await purgeTable('contact_messages');
  await purgeTable('payment_failure_logs');
  await purgeBucket(BUCKETS.photos);
  await purgeBucket(BUCKETS.documents);
  await purgeBucket(BUCKETS.materials);
  console.log('✅ Clean. Sequences keep counting upward (IDs stay unique).');
}

main().catch((e) => { console.error('Failed:', e.message); process.exit(1); });
