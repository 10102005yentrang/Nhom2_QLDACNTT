// GET /api/health: trạng thái app và kết nối DB (SELECT 1).
// 200 khi DB ok, 503 khi DB lỗi; dùng cho kiểm tra local và health check của Railway.
const express = require('express');
const config = require('../config/env');
const { ping } = require('../config/db');

const router = express.Router();

router.get('/', async (req, res) => {
  const body = {
    status: 'ok',
    db: 'ok',
    uptime_s: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  };

  try {
    await ping();
    return res.json(body);
  } catch (err) {
    console.warn('Health check: DB lỗi', err.code || err.message);
    body.status = 'error';
    body.db = 'error';
    if (!config.isProduction) {
      body.db_error = err.code || 'UNKNOWN';
    }
    return res.status(503).json(body);
  }
});

module.exports = router;
