// API danh mục Unit và các Lesson của một Unit.
const express = require('express');
const content = require('../services/content');
const requireAuth = require('../middleware/require-auth');
const parseId = require('../utils/parse-id');

const router = express.Router();

// Gắn cho cả router, không gắn từng route: chưa đăng nhập phải nhận 401 trước khi
// Express giải mã ID trên đường dẫn.
router.use(requireAuth);

// GET /api/units
router.get('/', async (req, res) => {
  res.json({ data: await content.listUnits(req.student.student_id) });
});

// GET /api/units/:id/lessons
router.get('/:id/lessons', async (req, res) => {
  const unitId = parseId(req.params.id);
  res.json({ data: await content.listLessons(req.student.student_id, unitId) });
});

module.exports = router;
