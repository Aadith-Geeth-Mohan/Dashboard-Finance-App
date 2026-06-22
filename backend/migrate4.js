const db = require('./db');

async function migrate() {
  await db.run(`CREATE TABLE IF NOT EXISTS net_worth_items (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name       TEXT NOT NULL,
    type       TEXT NOT NULL CHECK(type IN ('asset', 'liability')),
    value      DECIMAL(12,2) NOT NULL,
    category   TEXT DEFAULT 'Other',
    icon       TEXT DEFAULT '💰',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
  console.log('Net worth table created!');
}

migrate();