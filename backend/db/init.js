// backend/db/init.js
const fs   = require('fs');
const path = require('path');
const { run } = require('./index');

async function initDB() {
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');

  const statements = schema
    .replace(/--.*$/gm, '')           // strip comments
    .replace(/SERIAL PRIMARY KEY/gi, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/ON CONFLICT DO NOTHING/gi, 'OR IGNORE')
    .split(';')
    .map(s => s.trim())
    .filter(Boolean);

  for (const stmt of statements) {
    try { await run(stmt, []); } catch (_) {}
  }

  console.log('✅  SQLite DB initialised (sql.js)');
}

module.exports = initDB;