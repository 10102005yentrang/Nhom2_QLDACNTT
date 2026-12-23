// API tiến độ chung và vị trí tiếp tục học.
const express = require('express');
const progress = require('../services/progress');
const requireAuth = require('../middleware/require-auth');

const router = express.Router();

router.use(requireAuth);

// GET /api/progress
router.get('/', async (req, res) => {
  res.json({ data: await progress.getProgress(req.student.student_id) });
});

module.exports = router;
