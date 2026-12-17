const app = require('./app');
const env = require('./config/env');
const { ensureSeedAdmin } = require('./routes/admin.routes');

process.on('uncaughtException', (err) => {
  console.error('[UNCAUGHT EXCEPTION]', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('[UNHANDLED REJECTION]', reason);
});

app.listen(env.port, () => {
  console.log(`\n🚀 GiveLaurels backend running on ${env.backendUrl} (port ${env.port})`);
  console.log(`   Payment gateway : ${env.easebuzz.configured ? 'Easebuzz (' + env.easebuzz.env + ')' : 'MOCK (add EASEBUZZ_KEY/SALT to go live)'}`);
  console.log(`   SMS provider    : ${env.msg91.configured ? 'MSG91' : 'MOCK (OTPs print here; 000000 accepted)'}\n`);
  ensureSeedAdmin().catch((e) => console.error('[seed] admin seed failed:', e.message));
});

