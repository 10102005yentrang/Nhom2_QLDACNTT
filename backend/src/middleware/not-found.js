// Route không tồn tại -> 404 JSON (thay cho trang HTML mặc định của Express).
function notFound(req, res) {
  res.status(404).json({
    error: { code: 'NOT_FOUND', message: `Không có route ${req.method} ${req.path}` },
  });
}

module.exports = notFound;
