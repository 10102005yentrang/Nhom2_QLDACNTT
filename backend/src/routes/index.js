// Gom các router dưới tiền tố /api.
const express = require('express');
const activities = require('./activities');
const attempts = require('./attempts');
const auth = require('./auth');
const canDo = require('./can-do');
const health = require('./health');
const lessons = require('./lessons');
const progress = require('./progress');
const units = require('./units');
const vocabulary = require('./vocabulary');

const router = express.Router();

router.use('/health', health);
router.use('/auth', auth);
router.use('/units', units);
router.use('/lessons', lessons);
router.use('/activities', activities);
router.use('/attempts', attempts);
router.use('/progress', progress);
router.use('/can-do', canDo);
router.use('/vocabulary', vocabulary);

module.exports = router;
