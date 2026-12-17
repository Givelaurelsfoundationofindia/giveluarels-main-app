const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { fail } = require('../utils/respond');

function signToken(payload) {
  return jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

function readToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  try {
    return jwt.verify(header.slice(7), env.jwtSecret);
  } catch {
    return null;
  }
}

// Attaches req.user when a valid token is present; never blocks.
function attachUser(req, _res, next) {
  req.user = readToken(req);
  next();
}

function requireAdmin(req, res, next) {
  const user = readToken(req);
  if (!user || user.role !== 'admin') {
    return fail(res, 'Admin authentication required', 401);
  }
  req.user = user;
  next();
}

function requireStudent(req, res, next) {
  const user = readToken(req);
  if (!user || user.role !== 'student' || !user.registrationId) {
    return fail(res, 'Student authentication required', 401);
  }
  req.user = user;
  next();
}

// Only checks the JWT shape (role + bdmId present) — every route still
// re-reads bdms.is_active / cash_payment_enabled fresh from the database
// before acting, since a token issued before an admin disables a BDM (or
// revokes their cash permission) must not keep honoring the old state for
// its remaining 7-day lifetime.
function requireBdm(req, res, next) {
  const user = readToken(req);
  if (!user || user.role !== 'bdm' || !user.bdmId) {
    return fail(res, 'BDM authentication required', 401);
  }
  req.user = user;
  next();
}

module.exports = { signToken, attachUser, requireAdmin, requireStudent, requireBdm };
