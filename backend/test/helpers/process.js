// Chạy src/server.js ở tiến trình riêng để thử cấu hình khởi động.
const { spawn } = require('node:child_process');
const net = require('node:net');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '../..');

// Chọn cổng ngoài dải cổng tạm của hệ điều hành, để file test khác chạy song song
// (mở cổng 0) không chiếm mất cổng trước khi tiến trình con kịp mở.
async function freePort() {
  for (let tries = 0; tries < 50; tries += 1) {
    const port = 20000 + Math.floor(Math.random() * 10000);
    const isFree = await new Promise((resolve) => {
      const probe = net.createServer();
      probe.once('error', () => resolve(false));
      probe.listen(port, () => probe.close(() => resolve(true)));
    });
    if (isFree) return port;
  }
  throw new Error('Không tìm được cổng trống để chạy tiến trình con.');
}

// overrides: giá trị undefined nghĩa là xóa hẳn biến.
async function spawnServer(overrides = {}) {
  const port = await freePort();
  const env = { ...process.env, PORT: String(port), ...overrides };
  delete env.NODE_TEST_CONTEXT;
  for (const key of Object.keys(env)) if (env[key] === undefined) delete env[key];

  const child = spawn(process.execPath, ['src/server.js'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
  const server = { port, baseUrl: `http://127.0.0.1:${port}`, output: '', exitCode: null, child };
  child.stdout.on('data', (chunk) => (server.output += chunk));
  child.stderr.on('data', (chunk) => (server.output += chunk));
  server.exited = new Promise((resolve) => child.once('close', (code) => resolve((server.exitCode = code ?? -1))));

  server.stop = async () => {
    if (server.exitCode === null) child.kill('SIGKILL');
    await server.exited;
  };
  // 'ready' khi nhận HTTP, 'exited' khi tiến trình tự dừng.
  server.settled = async (timeoutMs = 15000) => {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (server.exitCode !== null) return 'exited';
      try {
        await (await fetch(`${server.baseUrl}/api/auth/me`)).text();
        return 'ready';
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }
    return 'timeout';
  };
  return server;
}

module.exports = { spawnServer };
