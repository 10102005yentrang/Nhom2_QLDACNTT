// Ký và đọc JWT bằng node:crypto, độc lập với thư viện backend đang dùng.
const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');

const encode = (value) => Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url');

function sign(payload, secret, header = { alg: 'HS256', typ: 'JWT' }) {
  const input = `${encode(header)}.${encode(payload)}`;
  return `${input}.${createHmac('sha256', secret).update(input).digest('base64url')}`;
}

function unsigned(payload, alg = 'none') {
  return `${encode({ alg, typ: 'JWT' })}.${encode(payload)}.`;
}

function decode(token) {
  const parts = token.split('.');
  assert.equal(parts.length, 3, 'cookie phiên phải là JWT gồm 3 phần');
  const [header, payload] = parts.slice(0, 2).map((part) => JSON.parse(Buffer.from(part, 'base64url').toString('utf8')));
  return { header, payload, parts };
}

module.exports = { sign, unsigned, decode, encode };
