// API lưu nháp và nộp một lượt làm bài. Mở lượt mới nằm ở routes/activities.js.
const express = require('express');
const attempt = require('../services/attempt');
const requireAuth = require('../middleware/require-auth');
const parseId = require('../utils/parse-id');

const router = express.Router();

router.use(requireAuth);

// PUT /api/attempts/:id/answers
router.put('/:id/answers', async (req, res) => {
  const attemptId = parseId(req.params.id);
  res.json({ data: await attempt.saveDraft(req.student.student_id, attemptId, req.body) });
});

// POST /api/attempts/:id/submit: nộp lại cùng lượt trả kết quả cũ
router.post('/:id/submit', async (req, res) => {
  const attemptId = parseId(req.params.id);
  res.json({ data: await attempt.submitAttempt(req.student.student_id, attemptId, req.body) });
});

module.exports = router;
