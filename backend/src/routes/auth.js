// API tài khoản: đăng ký, đăng nhập, đăng xuất, đổi mật khẩu, học sinh đang đăng nhập.
const express = require('express');
const account = require('../services/account');
const requireAuth = require('../middleware/require-auth');
const { startSession, endSession, readSession } = require('../utils/session');

const router = express.Router();

// POST /api/auth/register: đăng ký xong là đăng nhập luôn
router.post('/register', async (req, res) => {
  const { student, passwordHash } = await account.register(req.body, req.ip);
  startSession(res, student.student_id, passwordHash);
  res.status(201).json({ data: student });
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { student, passwordHash } = await account.login(req.body, req.ip);
  startSession(res, student.student_id, passwordHash);
  res.json({ data: student });
});

// POST /api/auth/logout: chưa đăng nhập vẫn trả 204. Tab của em A không được đăng xuất em B.
router.post('/logout', (req, res) => {
  const session = readSession(req);
  if (session) requireAuth.assertSameStudent(req, session.studentId);
  endSession(res, session);
  res.status(204).end();
});

// GET /api/auth/me
router.get('/me', requireAuth.requireSession, (req, res) => {
  res.json({ data: req.student });
});

// PUT /api/auth/password: máy này được cấp phiên mới, các máy khác phải đăng nhập lại
router.put('/password', requireAuth, async (req, res) => {
  const passwordHash = await account.changePassword(req.student, req.body, req.ip);
  startSession(res, req.student.student_id, passwordHash);
  res.status(204).end();
});

module.exports = router;
