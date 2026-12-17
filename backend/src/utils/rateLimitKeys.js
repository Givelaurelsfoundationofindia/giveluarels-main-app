const { ipKeyGenerator } = require('express-rate-limit');

// Logged-in students get their own rate-limit bucket (keyed by registration
// ID from their verified JWT - req.user is set by attachUser before any
// limiter runs). A school lab, a family Wi-Fi or a mobile carrier's CGNAT
// puts many students behind one IP, and keying them all on that IP let one
// busy dashboard 429 everyone else ("No Application Found"). Requests
// without a student token stay on the per-IP bucket exactly as before.
const studentOrIpKey = (req) => (
  req.user?.role === 'student' && req.user.registrationId
    ? `student:${req.user.registrationId}`
    : ipKeyGenerator(req.ip)
);

module.exports = { studentOrIpKey };
