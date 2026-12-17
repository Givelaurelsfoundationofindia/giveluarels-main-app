const assert = require('node:assert/strict');
const http = require('node:http');
const Module = require('node:module');
const { after, before, test } = require('node:test');

process.env.NODE_ENV = 'production';
process.env.VERCEL_ENV = 'production';
process.env.SUPABASE_URL = 'https://glf-test.invalid';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-glf-service-role-key';
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.ADMIN_PASSWORD = 'test-admin-password';
process.env.ALLOW_MOCK_PAYMENTS = 'true';
process.env.ALLOW_MOCK_SMS = 'true';
process.env.EXAM_SUPABASE_SERVICE_ROLE_KEY = '';
process.env.RDS_PASSWORD = '';

const adminStats = {
  totalRegistrations: 0,
  pendingRegistrations: 0,
  paidRegistrations: 0,
  successfulPayments: 0,
  totalRevenue: 0,
  failedPayments: 0,
  newMessages: 0,
  last7Days: [],
  byState: {},
  byClass: {},
  totalBdms: 1,
  activeBdms: 1,
};

const bdmRows = [{
  id: 'bdm-test-id',
  bdm_code: 'BDM-TEST',
  email: 'bdm@example.test',
  full_name: 'Test BDM',
  phone: '0000000000',
  cash_payment_enabled: false,
  is_active: true,
  created_at: '2026-01-01T00:00:00.000Z',
}];

function createQuery(table) {
  const query = {
    select() { return this; },
    eq() { return this; },
    neq() { return this; },
    not() { return this; },
    ilike() { return this; },
    gte() { return this; },
    lte() { return this; },
    in() { return this; },
    or() { return this; },
    order() { return this; },
    range() { return this; },
    limit() { return this; },
    insert() { return this; },
    update() { return this; },
    delete() { return this; },
    maybeSingle() { return Promise.resolve({ data: null, error: null }); },
    single() { return Promise.resolve({ data: null, error: null }); },
    then(resolve, reject) {
      const data = table === 'bdms' ? bdmRows : [];
      return Promise.resolve({ data, count: data.length, error: null }).then(resolve, reject);
    },
  };
  return query;
}

const mockSupabase = {
  from: createQuery,
  rpc: async (name) => ({
    data: name === 'get_admin_stats' ? adminStats : null,
    error: null,
  }),
  storage: { from: () => ({ createSignedUrl: async () => ({ data: null, error: null }) }) },
  auth: { signInWithPassword: async () => ({ data: null, error: null }) },
};

let supabaseClientCreations = 0;
const originalLoad = Module._load;
Module._load = function loadWithSupabaseMock(request, parent, isMain) {
  if (request === '@supabase/supabase-js') {
    return {
      createClient: () => {
        supabaseClientCreations += 1;
        return mockSupabase;
      },
    };
  }
  return originalLoad.call(this, request, parent, isMain);
};

let app;
let server;
let baseUrl;
let adminToken;
try {
  app = require('../src/app');
  const { signToken } = require('../src/middleware/auth');
  adminToken = signToken({ role: 'admin', adminId: 'test-admin', email: 'admin@example.test' });
} finally {
  Module._load = originalLoad;
}

before(async () => {
  server = http.createServer(app);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

async function get(path) {
  return fetch(`${baseUrl}${path}`, {
    headers: { authorization: `Bearer ${adminToken}` },
  });
}

test('production admin API starts without exam Supabase or RDS credentials', async () => {
  assert.equal(process.env.EXAM_SUPABASE_SERVICE_ROLE_KEY, '');
  assert.equal(process.env.RDS_PASSWORD, '');
  assert.equal(supabaseClientCreations, 1, 'only the GLF Supabase client should initialize at startup');
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 200);
});

test('admin stats, BDMs, and registrations work with GLF Supabase only', async () => {
  const statsResponse = await get('/api/admin/stats');
  assert.equal(statsResponse.status, 200);
  assert.equal((await statsResponse.json()).success, true);

  const bdmsResponse = await get('/api/admin/bdms');
  assert.equal(bdmsResponse.status, 200);
  const bdms = await bdmsResponse.json();
  assert.equal(bdms.success, true);
  assert.equal(bdms.data.rows[0].bdmCode, 'BDM-TEST');

  const registrationsResponse = await get('/api/admin/registrations');
  assert.equal(registrationsResponse.status, 200);
  const registrations = await registrationsResponse.json();
  assert.equal(registrations.success, true);
  assert.deepEqual(registrations.data.rows, []);
});

test('exam routes return a clear configuration error when exam credentials are missing', async () => {
  for (const path of [
    '/api/student/exam-results?registrationId=GTST-TEST',
    '/api/student/all-results',
    '/api/student/exam-result/GTST-TEST',
  ]) {
    const response = await fetch(`${baseUrl}${path}`);
    assert.equal(response.status, 503, path);
    const payload = await response.json();
    assert.equal(payload.success, false, path);
    assert.match(payload.message, /EXAM_SUPABASE_SERVICE_ROLE_KEY/, path);
  }
});

test('RDS validates its password only when an RDS connection is requested', () => {
  const rds = require('../src/config/rds');
  assert.throws(() => rds.getRdsPool(), /RDS_PASSWORD/);
});
