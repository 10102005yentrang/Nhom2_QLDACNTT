// Gom các router dưới tiền tố /api.
const express = require('express');
const auth = require('./auth');
const health = require('./health');
const units = require('./units');

const router = express.Router();

router.use('/health', health);
router.use('/auth', auth);
router.use('/units', units);

module.exports = router;
