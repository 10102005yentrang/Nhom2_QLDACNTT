// API nội dung, câu hỏi và bản nháp của một hoạt động; mở lượt làm bài, lưu bài tự đánh giá,
// xác nhận đã học.
const express = require('express');
const attempt = require('../services/attempt');
const content = require('../services/content');
const selfAssessment = require('../services/self-assessment');
const requireAuth = require('../middleware/require-auth');
const parseId = require('../utils/parse-id');

const router = express.Router();

router.use(requireAuth);

// GET /api/activities/:id: mở trang không tạo lượt làm
router.get('/:id', async (req, res) => {
  const activityId = parseId(req.params.id);
  res.json({ data: await content.getActivity(req.student.student_id, activityId) });
});

// POST /api/activities/:id/attempts: có nháp thì trả lại nháp (200), chưa có thì tạo (201)
router.post('/:id/attempts', async (req, res) => {
  const activityId = parseId(req.params.id);
  const result = await attempt.openAttempt(req.student.student_id, activityId);
  res.status(result.created ? 201 : 200).json({ data: result.attempt });
});

// PUT /api/activities/:id/self-assessment: hoạt động SELF
router.put('/:id/self-assessment', async (req, res) => {
  const activityId = parseId(req.params.id);
  res.json({ data: await selfAssessment.saveSelfAssessment(req.student.student_id, activityId, req.body) });
});

// POST /api/activities/:id/confirm: hoạt động NONE, bỏ qua body
router.post('/:id/confirm', async (req, res) => {
  const activityId = parseId(req.params.id);
  res.json({ data: await selfAssessment.confirmStudied(req.student.student_id, activityId) });
});

module.exports = router;
