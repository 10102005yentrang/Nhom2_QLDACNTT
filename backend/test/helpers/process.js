// Chạy src/server.js ở tiến trình riêng để thử cấu hình khởi động.
const { spawn } = require('node:child_process');
const net = require('node:net');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '../..');

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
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
