const path = require('path');
require('dotenv').config();
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

// Vercel sets VERCEL_ENV to 'production' on the live deployment (and
// 'preview'/'development' otherwise); NODE_ENV covers non-Vercel hosting.
const isProduction = process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production';

const env = {
  isProduction,
  port: parseInt(process.env.PORT || '8080', 10),
  backendUrl: process.env.BACKEND_URL || 'http://localhost:8080',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',

  supabaseUrl: process.env.SUPABASE_URL,
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY,

  examSupabaseUrl:
    process.env.EXAM_SUPABASE_URL || 'https://udyuqjhriadbdzehzvvp.supabase.co',
  examSupabaseServiceRoleKey: process.env.EXAM_SUPABASE_SERVICE_ROLE_KEY,

  // ── AWS RDS PostgreSQL (Exam Results & Snapshots) ───────
  rdsHost: process.env.RDS_HOST || 'database-1.crugccm26jpp.ap-south-1.rds.amazonaws.com',
  rdsPort: parseInt(process.env.RDS_PORT || '5432', 10),
  rdsUser: process.env.RDS_USER || 'Examportal',
  rdsPassword: process.env.RDS_PASSWORD,
  rdsDatabase: process.env.RDS_DATABASE || 'gtst_plus_snapshot',

  // No insecure fallback: an unset JWT_SECRET used to sign every token
  // (student and admin) with the literal string 'dev-secret', which is
  // public knowledge the moment this repo exists. Only local dev gets a
  // fallback so `npm run dev` still works out of the box.
  jwtSecret: process.env.JWT_SECRET || (isProduction ? null : 'dev-secret-local-only'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

  easebuzz: {
    key: process.env.EASEBUZZ_KEY || '',
    salt: process.env.EASEBUZZ_SALT || '',
    env: process.env.EASEBUZZ_ENV || 'test',
    forceMock: process.env.EASEBUZZ_FORCE_MOCK === 'true',
    get configured() {
      return Boolean(this.key && this.salt) && !this.forceMock;
    },
    // Direct hosted-checkout endpoint (the client's Easebuzz account uses
    // the form-POST "secure" flow, same as their previous backend).
    get payUrl() {
      return this.env === 'prod'
        ? 'https://pay.easebuzz.in/pay/secure'
        : 'https://testpay.easebuzz.in/pay/secure';
    },
  },

  msg91: {
    authKey: process.env.MSG91_AUTH_KEY || '',
    templateId: process.env.MSG91_TEMPLATE_ID || '',
    senderId: process.env.MSG91_SENDER_ID || 'GIVELF',
    regSuccessTemplateId: process.env.MSG91_REG_SUCCESS_TEMPLATE_ID || '',
    resetTemplateId: process.env.MSG91_RESET_TEMPLATE_ID || '',
    forceMock: process.env.SMS_FORCE_MOCK === 'true',
    get configured() {
      return Boolean(this.authKey && this.templateId) && !this.forceMock;
    },
  },

  corsOrigins: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),

  adminSeed: {
    email: process.env.ADMIN_EMAIL || 'admin@givelaurelsfoundation.com',
    password: process.env.ADMIN_PASSWORD || (isProduction ? null : 'Admin@123-local-only'),
  },

  // Explicit opt-in required to run payments/SMS in mock mode on the live
  // deployment - without this, a missing/misconfigured gateway key used to
  // silently fall back to trusting whatever the client sent (fake OTPs,
  // unverified "payment successful" callbacks) instead of failing loudly.
  allowMockPayments: process.env.ALLOW_MOCK_PAYMENTS === 'true',
  allowMockSms: process.env.ALLOW_MOCK_SMS === 'true',
};

if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
  throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in backend/.env');
}

if (isProduction) {
  const missing = [];
  if (!env.jwtSecret) missing.push('JWT_SECRET');
  if (!env.adminSeed.password) missing.push('ADMIN_PASSWORD');
  if (!env.easebuzz.configured && !env.allowMockPayments) {
    missing.push('EASEBUZZ_KEY/EASEBUZZ_SALT (or set ALLOW_MOCK_PAYMENTS=true to run payments in mock mode on purpose)');
  }
  if (!env.msg91.configured && !env.allowMockSms) {
    missing.push('MSG91_AUTH_KEY/MSG91_TEMPLATE_ID (or set ALLOW_MOCK_SMS=true to run OTPs in mock mode on purpose)');
  }
  if (missing.length) {
    throw new Error(`Refusing to start in production with insecure defaults. Missing: ${missing.join(', ')}`);
  }
}

module.exports = env;
