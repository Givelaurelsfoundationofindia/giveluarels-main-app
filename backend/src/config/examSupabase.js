const { createClient } = require('@supabase/supabase-js');
const env = require('./env');

let client = null;

function assertConfigured() {
  if (!env.examSupabaseServiceRoleKey) {
    const error = new Error('Exam results are not configured: EXAM_SUPABASE_SERVICE_ROLE_KEY is required.');
    error.status = 503;
    error.expose = true;
    throw error;
  }
}

function getExamSupabaseClient() {
  if (client) return client;
  assertConfigured();

  const url = env.examSupabaseUrl || 'https://udyuqjhriadbdzehzvvp.supabase.co';
  const key = env.examSupabaseServiceRoleKey;

  try {
    client = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  } catch (err) {
    console.error('[examSupabase] Client initialization error:', err);
  }

  return client;
}

const dummyQueryBuilder = {
  select: () => dummyQueryBuilder,
  eq: () => dummyQueryBuilder,
  neq: () => dummyQueryBuilder,
  order: () => dummyQueryBuilder,
  limit: () => dummyQueryBuilder,
  maybeSingle: async () => ({ data: null, error: null }),
  single: async () => ({ data: null, error: null }),
};

const dummyClient = {
  from: () => dummyQueryBuilder,
  auth: {},
};

module.exports = new Proxy({ assertConfigured }, {
  get(_target, prop) {
    if (prop === 'assertConfigured') return assertConfigured;
    const c = getExamSupabaseClient();
    if (c && c[prop]) {
      return typeof c[prop] === 'function' ? c[prop].bind(c) : c[prop];
    }
    if (dummyClient[prop]) return dummyClient[prop];
    return null;
  },
});

