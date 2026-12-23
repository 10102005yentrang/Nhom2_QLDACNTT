// API nội dung, câu hỏi và bản nháp của một hoạt động.
const express = require('express');
const content = require('../services/content');
const requireAuth = require('../middleware/require-auth');
const parseId = require('../utils/parse-id');

const router = express.Router();

router.use(requireAuth);

// GET /api/activities/:id: mở trang không tạo lượt làm
router.get('/:id', async (req, res) => {
  const activityId = parseId(req.params.id);
  res.json({ data: await content.getActivity(req.student.student_id, activityId) });
});

module.exports = router;
