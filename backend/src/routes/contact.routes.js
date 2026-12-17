const router = require('express').Router();
const { supabase } = require('../config/supabase');
const { ok, fail } = require('../utils/respond');
const { cleanString, assertEmail } = require('../utils/validate');

// POST /api/contact  { name, email, subject, message, source? }
router.post('/', async (req, res, next) => {
  try {
    const name = cleanString(req.body.name, 200);
    const message = cleanString(req.body.message, 5000);
    if (!name || !req.body.email || !message) return fail(res, 'Name, email and message are required', 400);
    const email = assertEmail(req.body.email);
    const { error } = await supabase.from('contact_messages').insert({
      name,
      email,
      subject: cleanString(req.body.subject, 300) || 'General enquiry',
      message,
      source: cleanString(req.body.source, 50) || 'website',
    });
    if (error) throw new Error(error.message);
    return ok(res, null, 'Message received — we will get back to you soon!');
  } catch (e) { next(e); }
});

module.exports = router;
