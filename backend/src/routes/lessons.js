// API một Lesson và danh sách hoạt động của nó (chưa có câu hỏi).
const express = require('express');
const content = require('../services/content');
const requireAuth = require('../middleware/require-auth');
const parseId = require('../utils/parse-id');

const router = express.Router();

router.use(requireAuth);

// GET /api/lessons/:id
router.get('/:id', async (req, res) => {
  const lessonId = parseId(req.params.id);
  res.json({ data: await content.getLesson(req.student.student_id, lessonId) });
});

module.exports = router;
