// Client HTTP nhỏ, mỗi đối tượng giữ cookie riêng như một trình duyệt.
const COOKIE_NAME = 'e6_session';
// Request treo (hết kết nối trong pool, khóa chéo) phải thành lỗi, không treo cả bộ test.
const REQUEST_TIMEOUT_MS = 20_000;

// Mọi response đi qua client đều được ghi lại để quét rò rỉ ở cuối file test.
const journal = [];

function parseSetCookie(line) {
  const [pair, ...rest] = line.split(';');
  const eq = pair.indexOf('=');
  const attributes = {};
  for (const part of rest) {
    const at = part.indexOf('=');
    const key = (at < 0 ? part : part.slice(0, at)).trim().toLowerCase();
    attributes[key] = at < 0 ? true : part.slice(at + 1).trim();
  }
  return { name: pair.slice(0, eq).trim(), value: pair.slice(eq + 1).trim(), attributes };
}

function isExpired({ attributes }) {
  if (attributes['max-age'] !== undefined) return Number(attributes['max-age']) <= 0;
  if (attributes.expires !== undefined) return Date.parse(attributes.expires) <= Date.now();
  return false;
}

class Client {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.cookies = new Map();
    this.student = null; // điền khi tạo bằng newStudent()
  }

  get session() {
    return this.cookies.get(COOKIE_NAME) ?? null;
  }

  set session(value) {
    if (value === null) this.cookies.delete(COOKIE_NAME);
    else this.cookies.set(COOKIE_NAME, value);
  }

  // options.json: gửi JSON; options.raw: gửi nguyên văn (kèm options.type).
  async request(method, path, { json, raw, type = 'application/json', headers = {} } = {}) {
    const init = { method, headers: { ...headers }, redirect: 'manual', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) };
    if (json !== undefined) init.body = JSON.stringify(json);
    else if (raw !== undefined) init.body = raw;
    if (init.body !== undefined && type) init.headers['content-type'] = type;
    if (this.cookies.size > 0) {
      init.headers.cookie = [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
    }

    const response = await fetch(this.baseUrl + path, init);
    const text = await response.text();
    const setCookies = response.headers.getSetCookie().map(parseSetCookie);
    for (const cookie of setCookies) {
      if (isExpired(cookie)) this.cookies.delete(cookie.name);
      else this.cookies.set(cookie.name, cookie.value);
    }

    let body;
    if (text !== '') {
      try {
        body = JSON.parse(text);
      } catch {
        body = undefined; // expectData/expectError sẽ báo kèm text
      }
    }
    const result = {
      method,
      path,
      status: response.status,
      headers: response.headers,
      text,
      body,
      setCookies,
      sessionCookie: setCookies.find((cookie) => cookie.name === COOKIE_NAME) ?? null,
    };
    journal.push(result);
    return result;
  }

  get(path, options) {
    return this.request('GET', path, options);
  }

  post(path, json, options) {
    return this.request('POST', path, { json, ...options });
  }

  put(path, json, options) {
    return this.request('PUT', path, { json, ...options });
  }
}

module.exports = { Client, COOKIE_NAME, journal, parseSetCookie, isExpired };
