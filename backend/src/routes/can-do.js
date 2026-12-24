// API đánh dấu mục "Now I can". Danh sách mục của một Unit nằm ở routes/units.js.
const express = require('express');
const canDo = require('../services/can-do');
const requireAuth = require('../middleware/require-auth');
const parseId = require('../utils/parse-id');

const router = express.Router();

router.use(requireAuth);

// PUT /api/can-do/:id
router.put('/:id', async (req, res) => {
  const canDoId = parseId(req.params.id);
  res.json({ data: await canDo.setCanDo(req.student.student_id, canDoId, req.body) });
});

module.exports = router;
