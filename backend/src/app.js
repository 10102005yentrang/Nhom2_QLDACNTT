// Express app (không listen ở đây để sau này test bằng supertest được).
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const config = require('./config/env');
const routes = require('./routes');
const notFound = require('./middleware/not-found');
const errorHandler = require('./middleware/error-handler');

const app = express();

app.disable('x-powered-by');
// Quyết định req.ip, dùng để chống dò mật khẩu; xem TRUST_PROXY ở backend/README.md.
app.set('trust proxy', config.trustProxy);
// Đặt trước mọi middleware để cả response lỗi cũng không bị trình duyệt lưu lại.
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use(cors({ origin: config.corsOrigins }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

if (config.trialMediaDir) {
  app.use('/api/trial-media', express.static(config.trialMediaDir, { index: false, redirect: false }));
}
app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
