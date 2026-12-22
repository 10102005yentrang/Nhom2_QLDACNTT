// Điểm khởi động: npm start / npm run dev.
const config = require('./config/env');
const app = require('./app');
const { pool, ping } = require('./config/db');

// Express 5 gọi callback này cả khi listen lỗi (truyền err); lỗi xử lý ở server.on('error').
const server = app.listen(config.port, (err) => {
  if (err) return;
  console.log(`API chạy tại http://localhost:${config.port} (NODE_ENV=${config.env})`);
  // Server vẫn chạy khi DB chưa sẵn sàng; /api/health sẽ báo 503.
  ping()
    .then(() => console.log(`Kết nối MySQL ok: ${config.db.host}:${config.db.port}/${config.db.name}`))
    .catch((err) => console.warn(`Chưa kết nối được MySQL (${err.code || err.message}). Kiểm tra DB_* trong .env.`));
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Cổng ${config.port} đang được dùng. Đổi PORT trong .env hoặc tắt tiến trình kia.`);
  } else {
    console.error(err);
  }
  process.exit(1);
});

function shutdown(signal) {
  console.log(`Nhận ${signal}, đang dừng...`);
  server.close(() => {
    pool.end().finally(() => process.exit(0));
  });
  // Không chờ mãi nếu còn kết nối HTTP treo.
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
