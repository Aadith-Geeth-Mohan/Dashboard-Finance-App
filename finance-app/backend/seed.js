const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

const dbPath = path.join(__dirname, '../finance.db');

initSqlJs().then(SQL => {
  const fileBuffer = fs.readFileSync(dbPath);
  const db = new SQL.Database(fileBuffer);

  db.run(`INSERT OR IGNORE INTO categories (name, icon, color_hex, user_id) VALUES
    ('Food & Dining', '🍔', '#f97316', NULL),
    ('Transport', '🚗', '#3b82f6', NULL),
    ('Shopping', '🛍', '#ec4899', NULL),
    ('Housing & Rent', '🏠', '#8b5cf6', NULL),
    ('Health', '💊', '#10b981', NULL),
    ('Entertainment', '🎬', '#f59e0b', NULL),
    ('Education', '📚', '#6366f1', NULL),
    ('Utilities', '⚡', '#64748b', NULL),
    ('Savings', '🏦', '#22c55e', NULL),
    ('Salary / Income', '💼', '#14b8a6', NULL),
    ('Other', '📌', '#94a3b8', NULL)`);

  fs.writeFileSync(dbPath, Buffer.from(db.export()));
  console.log('Seeded!');
});