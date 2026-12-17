// Uniform response envelope the frontend expects on every endpoint:
// { success: boolean, message: string, data: any }

const ok = (res, data = null, message = 'OK', status = 200) =>
  res.status(status).json({ success: true, message, data });

const fail = (res, message = 'Something went wrong', status = 400, extra = {}) =>
  res.status(status).json({ success: false, message, data: null, ...extra });

module.exports = { ok, fail };
