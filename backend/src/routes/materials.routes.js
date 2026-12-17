const router = require('express').Router();
const { supabase } = require('../config/supabase');
const { ok } = require('../utils/respond');

// GET /api/materials?classLevel=6  — public list of study materials
router.get('/', async (req, res, next) => {
  try {
    let q = supabase.from('study_materials').select('*').order('class_level').order('subject');
    if (req.query.classLevel) q = q.eq('class_level', String(req.query.classLevel));
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return ok(res, data.map((m) => ({
      id: m.id,
      classLevel: m.class_level,
      subject: m.subject,
      title: m.title,
      description: m.description,
      fileUrl: m.file_url,
      fileSize: m.file_size,
      createdAt: m.created_at,
    })));
  } catch (e) { next(e); }
});

module.exports = router;
