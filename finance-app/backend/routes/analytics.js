// backend/routes/analytics.js
const express  = require('express');
const db       = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// GET /api/analytics/summary?month=6&year=2024
router.get('/summary', async (req, res) => {
  try {
    const now   = new Date();
    const month = Number(req.query.month || now.getMonth() + 1);
    const year  = Number(req.query.year  || now.getFullYear());

    const totals = await db.all(
      `SELECT type, SUM(amount) AS total
       FROM transactions
       WHERE user_id = ?
         AND strftime('%m', date) = printf('%02d', ?)
         AND strftime('%Y', date) = ?
       GROUP BY type`,
      [req.userId, month, String(year)]
    );

    const income   = totals.find(r => r.type === 'income')?.total  || 0;
    const expenses = totals.find(r => r.type === 'expense')?.total || 0;

    const byCategory = await db.all(
      `SELECT c.id, c.name, c.icon, c.color_hex,
              SUM(t.amount) AS total,
              COUNT(t.id)   AS count
       FROM transactions t
       JOIN categories c ON t.category_id = c.id
       WHERE t.user_id = ?
         AND t.type = 'expense'
         AND strftime('%m', t.date) = printf('%02d', ?)
         AND strftime('%Y', t.date) = ?
       GROUP BY c.id
       ORDER BY total DESC`,
      [req.userId, month, String(year)]
    );

    const daily = await db.all(
      `SELECT date, SUM(amount) AS total
       FROM transactions
       WHERE user_id = ? AND type = 'expense'
         AND strftime('%m', date) = printf('%02d', ?)
         AND strftime('%Y', date) = ?
       GROUP BY date
       ORDER BY date`,
      [req.userId, month, String(year)]
    );

    res.json({ month, year, income: Number(income), expenses: Number(expenses),
               net: Number(income) - Number(expenses), byCategory, daily });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/analytics/trends?months=6
router.get('/trends', async (req, res) => {
  try {
    const months = Math.min(Number(req.query.months || 6), 24);
    const rows = await db.all(
      `SELECT strftime('%Y-%m', date) AS month_key,
              type,
              SUM(amount) AS total
       FROM transactions
       WHERE user_id = ?
         AND date >= date('now', ?)
       GROUP BY month_key, type
       ORDER BY month_key`,
      [req.userId, `-${months} months`]
    );

    const map = {};
    for (const row of rows) {
      if (!map[row.month_key]) map[row.month_key] = { month: row.month_key, income: 0, expenses: 0 };
      map[row.month_key][row.type === 'income' ? 'income' : 'expenses'] = Number(row.total);
    }
    res.json(Object.values(map));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/analytics/top-merchants?month=&year=&limit=5
router.get('/top-merchants', async (req, res) => {
  try {
    const now   = new Date();
    const month = Number(req.query.month || now.getMonth() + 1);
    const year  = Number(req.query.year  || now.getFullYear());
    const limit = Number(req.query.limit || 5);

    const rows = await db.all(
      `SELECT merchant, SUM(amount) AS total, COUNT(*) AS count
       FROM transactions
       WHERE user_id = ? AND type = 'expense' AND merchant IS NOT NULL
         AND strftime('%m', date) = printf('%02d', ?)
         AND strftime('%Y', date) = ?
       GROUP BY merchant
       ORDER BY total DESC
       LIMIT ?`,
      [req.userId, month, String(year), limit]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/analytics/heatmap?year=2026
// Returns daily spending totals for the full year (for heatmap calendar)
router.get('/heatmap', async (req, res) => {
  try {
    const year = Number(req.query.year || new Date().getFullYear());
    const rows = await db.all(
      `SELECT date, SUM(amount) AS total
       FROM transactions
       WHERE user_id = ? AND type = 'expense'
         AND strftime('%Y', date) = ?
       GROUP BY date
       ORDER BY date`,
      [req.userId, String(year)]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;