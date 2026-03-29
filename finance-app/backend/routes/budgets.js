// backend/routes/budgets.js
const express  = require('express');
const db       = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// GET /api/budgets?month=&year=  — returns budgets + current spend
router.get('/', async (req, res) => {
  try {
    const now   = new Date();
    const month = Number(req.query.month || now.getMonth() + 1);
    const year  = Number(req.query.year  || now.getFullYear());

    const rows = await db.all(
      `SELECT b.*, c.name AS category_name, c.icon, c.color_hex,
              COALESCE(s.spent, 0) AS spent,
              ROUND(COALESCE(s.spent, 0) / b.monthly_limit * 100, 1) AS pct_used
       FROM budgets b
       JOIN categories c ON b.category_id = c.id
       LEFT JOIN (
         SELECT category_id, SUM(amount) AS spent
         FROM transactions
         WHERE user_id = ? AND type = 'expense'
           AND strftime('%m', date) = printf('%02d', ?)
           AND strftime('%Y', date) = ?
         GROUP BY category_id
       ) s ON s.category_id = b.category_id
       WHERE b.user_id = ? AND b.month = ? AND b.year = ?
       ORDER BY pct_used DESC`,
      [req.userId, month, String(year), req.userId, month, year]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/budgets — upsert a budget limit
router.post('/', async (req, res) => {
  try {
    const now = new Date();
    const { category_id, monthly_limit, month = now.getMonth() + 1, year = now.getFullYear() } = req.body;
    if (!category_id || !monthly_limit) return res.status(400).json({ error: 'category_id and monthly_limit required' });

    // Upsert
    await db.run(
      `INSERT INTO budgets (user_id, category_id, monthly_limit, month, year)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id, category_id, month, year)
       DO UPDATE SET monthly_limit = excluded.monthly_limit`,
      [req.userId, category_id, monthly_limit, month, year]
    );

    const row = await db.get(
      'SELECT * FROM budgets WHERE user_id = ? AND category_id = ? AND month = ? AND year = ?',
      [req.userId, category_id, month, year]
    );
    res.status(201).json(row);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/budgets/:id
router.delete('/:id', async (req, res) => {
  try {
    const { changes } = await db.run(
      'DELETE FROM budgets WHERE id = ? AND user_id = ?',
      [req.params.id, req.userId]
    );
    if (!changes) return res.status(404).json({ error: 'Budget not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
