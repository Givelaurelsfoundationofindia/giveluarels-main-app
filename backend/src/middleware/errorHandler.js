const { fail } = require('../utils/respond');

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error(`[error] ${req.method} ${req.originalUrl}:`, err);
  if (res.headersSent) return;
  const status = err.status || 500;
  fail(res, err.expose ? err.message : 'Internal server error', status);
}

function notFound(req, res) {
  fail(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
    this.expose = true;
  }
}

module.exports = { errorHandler, notFound, HttpError };
