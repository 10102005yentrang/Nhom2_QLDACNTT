// Dựng và dọn database test. Mọi hàm đều từ chối chạy ngoài english6_test.
const { TEST_DB } = require('./env');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const mysql = require('mysql2/promise');

const SCHEMA_FILE = path.resolve(__dirname, '../../db/schema.sql');
const LOCK_NAME = 'english6_test_suite';

let admin = null; // kết nối riêng cho DDL và dữ liệu mẫu, tách khỏi pool của app

function loadConfig() {
  const config = require('../../src/config/env');
  if (config.db.name !== TEST_DB) {
    throw new Error(`Từ chối chạy test: DB_NAME là "${config.db.name}", cần "${TEST_DB}".`);
  }
  return config;
}

async function assertTestDatabase() {
  const [[row]] = await admin.query('SELECT DATABASE() AS name');
  assert.equal(row.name, TEST_DB, 'kết nối test phải đứng ở database test');
}

async function open() {
  const { db } = loadConfig();
  admin = await mysql.createConnection({
    host: db.host,
    port: db.port,
    user: db.user,
    password: db.password,
    database: TEST_DB,
    charset: 'utf8mb4_0900_ai_ci',
    timezone: 'Z',
    multipleStatements: true,
    allowPublicKeyRetrieval: db.allowPublicKeyRetrieval,
  });
  await assertTestDatabase();
  // Transaction bị treo của app không được làm lệnh dọn chờ vô hạn.
  await admin.query('SET SESSION lock_wait_timeout = 10, innodb_lock_wait_timeout = 10');
  // Hai lần chạy test cùng lúc sẽ xóa bảng của nhau, nên xếp hàng.
  const [[lock]] = await admin.query('SELECT GET_LOCK(?, 60) AS ok', [LOCK_NAME]);
  if (Number(lock.ok) !== 1) throw new Error('Có lần chạy test khác đang giữ database english6_test.');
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

async function dropTables() {
  await assertTestDatabase();
  const names = await tableNames();
  await withoutForeignKeys(async () => {
    for (const name of names) await admin.query('DROP TABLE ??', [name]);
  });
}

async function loadSchema() {
  await dropTables();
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
  const connection = admin;
  await dropTables();
  admin = null;
  await connection.end();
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
