// Gom các router dưới tiền tố /api.
const express = require('express');
const activities = require('./activities');
const auth = require('./auth');
const health = require('./health');
const lessons = require('./lessons');
const units = require('./units');

const router = express.Router();

router.use('/health', health);
router.use('/auth', auth);
router.use('/units', units);
router.use('/lessons', lessons);
router.use('/activities', activities);

module.exports = router;
