// Gọi API từ nhiều IP nguồn khác nhau trong dải 127.0.0.0/8, để thử chống dò mật khẩu (B3).
const assert = require('node:assert/strict');
const http = require('node:http');
const { expectError } = require('./expect');

const WRONG = 'sai-mat-khau';
let lastIp = 1;
const newIp = () => `127.0.0.${(lastIp += 1)}`;

// fetch không chọn được IP nguồn nên dùng node:http. Trả cùng dạng với Client.
function sendFrom(method, path, json, { ip, session, headers = {}, baseUrl } = {}) {
  const payload = json === undefined ? '' : JSON.stringify(json);
  return new Promise((resolve, reject) => {
    const request = http.request(baseUrl + path, {
      method, localAddress: ip, agent: false,
      headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(payload), ...(session ? { cookie: `e6_session=${session}` } : {}), ...headers },
    }, (response) => {
      let text = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => (text += chunk));
      response.on('end', () => resolve({
        method, path, status: response.statusCode, headers: new Headers(Object.entries(response.headers).map(([key, value]) => [key, String(value)])),
        text, body: text === '' ? undefined : JSON.parse(text),
      }));
    });
    request.on('error', reject);
    request.end(payload);
  });
}

function expectBlocked(res) {
  const error = expectError(res, 429, 'TOO_MANY_ATTEMPTS');
  const seconds = Number(res.headers.get('retry-after'));
  assert.ok(Number.isInteger(seconds) && seconds > 0 && seconds <= 3600, `Retry-After: ${res.headers.get('retry-after')}`);
  assert.match(error.message, /\d/, 'thông báo phải có thời gian chờ');
  assert.match(error.message, /phút|giây/, 'thông báo phải bằng tiếng Việt');
  return seconds;
}

// Gọi attempt() đến khi bị chặn; trả { failures, seconds }. Mỗi lần chưa bị chặn phải là lỗi thường.
async function untilBlocked(attempt, status = 401, code = 'INVALID_CREDENTIALS', max = 25) {
  for (let failures = 0; failures <= max; failures += 1) {
    const res = await attempt(failures);
    if (res.status === 429) return { failures, seconds: expectBlocked(res), res };
    expectError(res, status, code);
  }
  return assert.fail(`sai ${max} lần vẫn chưa bị chặn`);
}

// Bộ đếm sống cùng tiến trình test, nên mỗi ca dùng IP riêng từ newIp().
function createLoginTools(t) {
  const send = (method, path, json, options = {}) => sendFrom(method, path, json, { baseUrl: t.baseUrl, ...options });
  const login = (username, password, options) => send('POST', '/api/auth/login', { username, password }, options);
  return { send, login };
}

module.exports = { WRONG, newIp, createLoginTools, expectBlocked, untilBlocked };
