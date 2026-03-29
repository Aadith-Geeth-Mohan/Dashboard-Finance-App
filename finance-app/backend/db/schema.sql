-- ============================================
-- PERSONAL FINANCE APP — DATABASE SCHEMA
-- Compatible with PostgreSQL & SQLite
-- ============================================

-- USERS
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  currency      VARCHAR(10) DEFAULT '₹',
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- CATEGORIES  (user_id NULL = global default)
CREATE TABLE IF NOT EXISTS categories (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(80) NOT NULL,
  icon       VARCHAR(10) DEFAULT '💰',
  color_hex  VARCHAR(7)  DEFAULT '#6366f1',
  user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- TRANSACTIONS
CREATE TABLE IF NOT EXISTS transactions (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id INTEGER     REFERENCES categories(id) ON DELETE SET NULL,
  amount      DECIMAL(12,2) NOT NULL CHECK (amount > 0),
  type        VARCHAR(10)   NOT NULL CHECK (type IN ('income','expense')),
  description TEXT,
  merchant    VARCHAR(150),
  date        DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- BUDGETS
CREATE TABLE IF NOT EXISTS budgets (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id   INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  monthly_limit DECIMAL(12,2) NOT NULL CHECK (monthly_limit > 0),
  month         INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  year          INTEGER NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, category_id, month, year)
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_txn_user     ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_txn_date     ON transactions(date);
CREATE INDEX IF NOT EXISTS idx_txn_category ON transactions(category_id);
CREATE INDEX IF NOT EXISTS idx_budget_user  ON budgets(user_id, month, year);

-- ============================================
-- SEED: GLOBAL DEFAULT CATEGORIES
-- ============================================
INSERT INTO categories (name, icon, color_hex, user_id) VALUES
  ('Food & Dining',   '🍔', '#f97316', NULL),
  ('Transport',       '🚗', '#3b82f6', NULL),
  ('Shopping',        '🛍️',  '#ec4899', NULL),
  ('Housing & Rent',  '🏠', '#8b5cf6', NULL),
  ('Health',          '💊', '#10b981', NULL),
  ('Entertainment',   '🎬', '#f59e0b', NULL),
  ('Education',       '📚', '#6366f1', NULL),
  ('Utilities',       '⚡', '#64748b', NULL),
  ('Savings',         '🏦', '#22c55e', NULL),
  ('Salary / Income', '💼', '#14b8a6', NULL),
  ('Other',           '📌', '#94a3b8', NULL)
ON CONFLICT DO NOTHING;
