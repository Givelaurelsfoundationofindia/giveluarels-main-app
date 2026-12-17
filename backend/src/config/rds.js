const { Pool } = require('pg');
const env = require('./env');

let pool = null;

function assertConfigured() {
  if (!env.rdsPassword) {
    const error = new Error('Exam results are not configured: RDS_PASSWORD is required for RDS queries.');
    error.status = 503;
    error.expose = true;
    throw error;
  }
}

function getRdsPool() {
  if (!pool) {
    assertConfigured();
    pool = new Pool({
      host: env.rdsHost,
      port: env.rdsPort,
      user: env.rdsUser,
      password: env.rdsPassword,
      database: env.rdsDatabase,
      ssl: { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });

    pool.on('error', (err) => {
      console.error('[RDS Pool Error]:', err.message);
    });
  }
  return pool;
}

module.exports = {
  assertConfigured,
  getRdsPool,
  query: (text, params) => getRdsPool().query(text, params),
};
