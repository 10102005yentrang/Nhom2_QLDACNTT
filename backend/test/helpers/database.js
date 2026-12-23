// Dựng và xóa database của file test đang chạy. Mọi lệnh đều từ chối tên khác TEST_DB.
const { TEST_DB, assertTestDbName } = require('./env');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const mysql = require('mysql2/promise');

const SCHEMA_FILE = path.resolve(__dirname, '../../db/schema.sql');

let admin = null; // kết nối riêng cho DDL và dữ liệu mẫu, tách khỏi pool của app

function loadConfig() {
  const config = require('../../src/config/env');
  assertTestDbName(config.db.name);
  return config;
}

async function assertTestDatabase() {
  const [[row]] = await admin.query('SELECT DATABASE() AS name');
  assertTestDbName(row.name);
}

async function open() {
  const { db } = loadConfig();
  // Chưa chọn database: database của file này có thể chưa tồn tại.
  admin = await mysql.createConnection({
    host: db.host,
    port: db.port,
    user: db.user,
    password: db.password,
    charset: 'utf8mb4_0900_ai_ci',
    timezone: 'Z',
    multipleStatements: true,
    allowPublicKeyRetrieval: db.allowPublicKeyRetrieval,
  });
  // Transaction bị treo của app không được làm lệnh dọn chờ vô hạn.
  await admin.query('SET SESSION lock_wait_timeout = 10, innodb_lock_wait_timeout = 10');
  // Cùng một file chạy hai lần cùng lúc sẽ xóa database của nhau, nên xếp hàng.
  const [[lock]] = await admin.query('SELECT GET_LOCK(?, 60) AS ok', [TEST_DB]);
  if (Number(lock.ok) !== 1) {
    await disconnect();
    throw new Error(`Có lần chạy test khác đang giữ database ${TEST_DB}.`);
  }
}

async function disconnect() {
  const connection = admin;
  admin = null;
  await connection.end();
}

async function dropDatabase() {
  assertTestDbName(TEST_DB);
  await admin.query('DROP DATABASE IF EXISTS ??', [TEST_DB]);
}

async function tableNames() {
  const [rows] = await admin.query(
    "SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE'"
  );
  return rows.map((row) => row.name);
}

async function withoutForeignKeys(work) {
  await admin.query('SET FOREIGN_KEY_CHECKS = 0');
  try {
    await work();
  } finally {
    await admin.query('SET FOREIGN_KEY_CHECKS = 1');
  }
}

// Tạo database trống rồi nạp schema. Bản sót lại của lần chạy bị ngắt bị xóa ở đây.
async function loadSchema() {
  await dropDatabase();
  await admin.query('CREATE DATABASE ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci', [TEST_DB]);
  await admin.query('USE ??', [TEST_DB]);
  await assertTestDatabase();
  const sql = fs
    .readFileSync(SCHEMA_FILE, 'utf8')
    .replace(/^\s*CREATE\s+DATABASE[^;]*;/gim, '')
    .replace(/^\s*USE\s+[^;]*;/gim, '');
  assert.doesNotMatch(sql, /^\s*(USE\s|CREATE\s+DATABASE)/im, 'phải bỏ hết lệnh chọn database');
  await admin.query(sql);
  await assertTestDatabase();
}

// Xóa dữ liệu, giữ bảng và bộ đếm AUTO_INCREMENT (id cũ không dùng lại).
async function clearData() {
  await assertTestDatabase();
  const names = await tableNames();
  await withoutForeignKeys(async () => {
    for (const name of names) await admin.query('DELETE FROM ??', [name]);
  });
}

async function close() {
  if (!admin) return;
  try {
    await dropDatabase();
  } finally {
    await disconnect();
  }
}

async function query(sql, params) {
  const [rows] = await admin.query(sql, params);
  return rows;
}

async function one(sql, params) {
  const rows = await query(sql, params);
  return rows[0] ?? null;
}

// Đếm dòng: count('attempt', { student_id: 1 })
async function count(table, where = {}) {
  const keys = Object.keys(where);
  const filter = keys.map(() => '?? <=> ?').join(' AND ') || '1 = 1';
  const row = await one(`SELECT COUNT(*) AS n FROM ?? WHERE ${filter}`, [
    table,
    ...keys.flatMap((key) => [key, where[key]]),
  ]);
  return Number(row.n);
}

module.exports = { open, loadSchema, clearData, close, query, one, count };
