// API thử nghiệm đọc học liệu: danh sách Unit và Lesson của một Unit.
// Truy vấn luôn dùng placeholder "?", không nối chuỗi SQL.
const express = require('express');
const { pool } = require('../config/db');
const HttpError = require('../utils/http-error');

const router = express.Router();

// id phải là số nguyên dương (khóa BIGINT UNSIGNED AUTO_INCREMENT).
function parseId(raw) {
  if (!/^\d{1,16}$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

// GET /api/units
router.get('/', async (req, res) => {
  const [rows] = await pool.query(
    `SELECT unit_id, code, volume, unit_type, number, title, sort_order, is_published
       FROM unit
      ORDER BY sort_order`,
  );
  res.json({ data: rows });
});

// GET /api/units/:id/lessons
router.get('/:id/lessons', async (req, res) => {
  const unitId = parseId(req.params.id);
  if (unitId === null) {
    throw new HttpError(400, 'INVALID_ID', 'id của Unit phải là số nguyên dương');
  }

  const [units] = await pool.query('SELECT unit_id FROM unit WHERE unit_id = ?', [unitId]);
  if (units.length === 0) {
    throw new HttpError(404, 'UNIT_NOT_FOUND', `Không tìm thấy Unit có id ${unitId}`);
  }

  const [rows] = await pool.query(
    `SELECT lesson_id, unit_id, code, lesson_type, title, page_from, page_to, sort_order
       FROM lesson
      WHERE unit_id = ?
      ORDER BY sort_order`,
    [unitId],
  );
  res.json({ data: rows });
});

module.exports = router;
