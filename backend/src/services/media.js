// Metadata hình và audio gửi cho học sinh: { media_id, media_type, url, duration_sec }.
// Nơi gọi phải tự bỏ media chưa được phép hiện.
const { pool } = require('../config/db');

// Trả Map media_id -> media.
async function loadMedia(ids) {
  if (ids.length === 0) return new Map();
  const [rows] = await pool.query(
    'SELECT media_id, media_type, url, duration_sec FROM media_asset WHERE media_id IN (?)',
    [ids],
  );
  return new Map(rows.map((row) => [row.media_id, {
    media_id: row.media_id,
    media_type: row.media_type,
    url: row.url,
    duration_sec: row.duration_sec === null ? null : Number(row.duration_sec),
  }]));
}

module.exports = { loadMedia };
