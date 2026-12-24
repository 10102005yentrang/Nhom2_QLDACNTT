// API tra từ.
const express = require('express');
const vocabulary = require('../services/vocabulary');
const requireAuth = require('../middleware/require-auth');

const router = express.Router();

router.use(requireAuth);

// GET /api/vocabulary?unit_id=&q=
router.get('/', async (req, res) => {
  res.json({ data: await vocabulary.searchVocabulary(req.student.student_id, req.query) });
});

module.exports = router;
