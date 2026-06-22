// backend/db/index.js  — uses sql.js (no native compilation needed)
const path = require('path');
const fs   = require('fs');
const initSqlJs = require('sql.js');

const DB_PATH = path.join(__dirname, '../../finance.db');

let _db = null;

async function getDB() {
  if (_db) return _db;
  const SQL = await initSqlJs();
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    _db = new SQL.Database(fileBuffer);
  } else {
    _db = new SQL.Database();
  }
  return _db;
}

function save(db) {
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

async function run(sql, params = []) {
  const db = await getDB();
  db.run(sql, params);
  save(db);
  return { lastID: db.exec("SELECT last_insert_rowid() AS id")[0]?.values[0][0], changes: 1 };
}

async function get(sql, params = []) {
  const db = await getDB();
  const res = db.exec(sql, params);
  if (!res.length || !res[0].values.length) return undefined;
  const { columns, values } = res[0];
  return Object.fromEntries(columns.map((c, i) => [c, values[0][i]]));
}

async function all(sql, params = []) {
  const db = await getDB();
  const res = db.exec(sql, params);
  if (!res.length) return [];
  const { columns, values } = res[0];
  return values.map(row => Object.fromEntries(columns.map((c, i) => [c, row[i]])));
}

module.exports = { run, get, all };