// Đếm số lần sai theo khóa, chỉ trong bộ nhớ: khởi động lại server là đếm lại từ đầu, và mỗi
// tiến trình đếm riêng.
//   limit: số lần sai thì bị chặn, tính trong windowMs kể từ lần sai đầu tiên.
//   blockMs: thời gian chặn, kể từ lần sai thứ limit.
//   maxKeys: giới hạn bộ nhớ.
function createFailureCounter({ limit, windowMs, blockMs, maxKeys }) {
  const entries = new Map(); // khóa -> { count, expiresAt }, khóa thêm trước đứng trước

  function current(key) {
    const entry = entries.get(key);
    if (!entry || entry.expiresAt > Date.now()) return entry;
    entries.delete(key);
    return undefined;
  }

  // Bỏ các khóa cũ đã hết hạn; vẫn đầy thì bỏ khóa cũ nhất.
  function makeRoom() {
    for (const [key, entry] of entries) {
      if (entry.expiresAt > Date.now() && entries.size < maxKeys) return;
      entries.delete(key);
    }
  }

  return {
    // Số mili giây còn bị chặn; 0 là không bị chặn.
    blockedFor(key) {
      const entry = current(key);
      return entry && entry.count >= limit ? entry.expiresAt - Date.now() : 0;
    },
    // Ghi một lần sai; trả hàm để rút lại lần đó.
    add(key) {
      let entry = current(key);
      if (!entry) {
        makeRoom();
        entry = { count: 0, expiresAt: Date.now() + windowMs };
        entries.set(key, entry);
      }
      entry.count += 1;
      if (entry.count === limit) entry.expiresAt = Date.now() + blockMs;
      return () => { entry.count -= 1; };
    },
    clear(key) {
      entries.delete(key);
    },
  };
}

module.exports = { createFailureCounter };
