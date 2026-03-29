// backend/routes/transactions.js
const express  = require('express');
const db       = require('../db');
const { authenticate } = require('../middleware/auth');
const { autoCategory } = require('../services/categorizer');

const router = express.Router();
router.use(authenticate);

// GET /api/transactions  — list with filters
router.get('/', async (req, res) => {
  try {
    const { category, type, from, to, limit = 50, offset = 0, search } = req.query;
    let sql = `
      SELECT t.*, c.name AS category_name, c.icon AS category_icon, c.color_hex
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      WHERE t.user_id = ?
    `;
    const params = [req.userId];

    if (category)  { sql += ' AND t.category_id = ?';          params.push(category); }
    if (type)      { sql += ' AND t.type = ?';                  params.push(type); }
    if (from)      { sql += ' AND t.date >= ?';                 params.push(from); }
    if (to)        { sql += ' AND t.date <= ?';                 params.push(to); }
    if (search)    { sql += ' AND (t.description LIKE ? OR t.merchant LIKE ?)';
                     params.push(`%${search}%`, `%${search}%`); }

    sql += ' ORDER BY t.date DESC, t.created_at DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), Number(offset));

    const rows = await db.all(sql, params);

    const countSql = sql.replace(
      /SELECT t\.\*, c\.name.*?FROM/s,
      'SELECT COUNT(*) AS total FROM'
    ).replace(/ORDER BY.*$/, '');
    const { total } = await db.get(countSql, params.slice(0, -2));

    res.json({ data: rows, total: Number(total), limit: Number(limit), offset: Number(offset) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/transactions/recurring-notifications
router.get('/recurring-notifications', async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const rows = await db.all(
      `SELECT * FROM transactions
       WHERE user_id = ? AND is_recurring = 1
         AND recurring_notify = 1
         AND date = ?
       ORDER BY created_at DESC`,
      [req.userId, today]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/transactions/export/csv
router.get('/export/csv', async (req, res) => {
  try {
    const rows = await db.all(
      `SELECT t.date, t.description, t.merchant, t.type, t.amount,
              c.name AS category
       FROM transactions t
       LEFT JOIN categories c ON t.category_id = c.id
       WHERE t.user_id = ?
       ORDER BY t.date DESC`,
      [req.userId]
    );

    const header = 'Date,Description,Merchant,Type,Amount,Category';
    const lines  = rows.map(r =>
      `${r.date},"${r.description || ''}","${r.merchant || ''}",${r.type},${r.amount},"${r.category || ''}"`
    );

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="transactions.csv"');
    res.send([header, ...lines].join('\n'));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/transactions/search/global
router.get('/search/global', async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.json([]);
    const rows = await db.all(
      `SELECT t.id, t.date, t.description, t.merchant, t.type, t.amount,
              c.name AS category_name, c.icon AS category_icon, c.color_hex
       FROM transactions t
       LEFT JOIN categories c ON t.category_id = c.id
       WHERE t.user_id = ?
         AND (t.description LIKE ? OR t.merchant LIKE ? OR c.name LIKE ?)
       ORDER BY t.date DESC LIMIT 8`,
      [req.userId, `%${q}%`, `%${q}%`, `%${q}%`]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/transactions/:id
router.get('/:id', async (req, res) => {
  try {
    const row = await db.get(
      `SELECT t.*, c.name AS category_name, c.icon AS category_icon, c.color_hex
       FROM transactions t LEFT JOIN categories c ON t.category_id = c.id
       WHERE t.id = ? AND t.user_id = ?`,
      [req.params.id, req.userId]
    );
    if (!row) return res.status(404).json({ error: 'Transaction not found' });
    res.json(row);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/transactions
router.post('/', async (req, res) => {
  try {
    let { amount, type, description, merchant, date, category_id,
          is_recurring, recurring_interval, recurring_notify, next_recur_date,
          notes, tags } = req.body;
    if (!amount || !type) return res.status(400).json({ error: 'amount and type are required' });

    if (!category_id && description) {
      category_id = await autoCategory(description, merchant, req.userId);
    }

    const { lastID } = await db.run(
      `INSERT INTO transactions
        (user_id, category_id, amount, type, description, merchant, date,
         is_recurring, recurring_interval, recurring_notify, next_recur_date,
         notes, tags)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.userId, category_id || null, amount, type,
        description || null, merchant || null,
        date || new Date().toISOString().split('T')[0],
        is_recurring || 0,
        recurring_interval || null,
        recurring_notify !== undefined ? recurring_notify : 1,
        next_recur_date || null,
        notes || null,
        tags || null,
      ]
    );

    const created = await db.get(
      `SELECT t.*, c.name AS category_name, c.icon AS category_icon, c.color_hex
       FROM transactions t LEFT JOIN categories c ON t.category_id = c.id WHERE t.id = ?`,
      [lastID]
    );
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/transactions/:id
router.put('/:id', async (req, res) => {
  try {
    const { amount, type, description, merchant, date, category_id,
            is_recurring, recurring_interval, recurring_notify, next_recur_date,
            notes, tags } = req.body;
    const existing = await db.get('SELECT id FROM transactions WHERE id = ? AND user_id = ?', [req.params.id, req.userId]);
    if (!existing) return res.status(404).json({ error: 'Transaction not found' });

    await db.run(
      `UPDATE transactions
       SET amount=?, type=?, description=?, merchant=?, date=?, category_id=?,
           is_recurring=?, recurring_interval=?, recurring_notify=?, next_recur_date=?,
           notes=?, tags=?
       WHERE id = ? AND user_id = ?`,
      [
        amount, type, description, merchant, date, category_id,
        is_recurring || 0, recurring_interval || null,
        recurring_notify !== undefined ? recurring_notify : 1,
        next_recur_date || null,
        notes || null,
        tags || null,
        req.params.id, req.userId,
      ]
    );

    const updated = await db.get(
      `SELECT t.*, c.name AS category_name, c.icon AS category_icon, c.color_hex
       FROM transactions t LEFT JOIN categories c ON t.category_id = c.id WHERE t.id = ?`,
      [req.params.id]
    );
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/transactions/:id
router.delete('/:id', async (req, res) => {
  try {
    const { changes } = await db.run(
      'DELETE FROM transactions WHERE id = ? AND user_id = ?',
      [req.params.id, req.userId]
    );
    if (!changes) return res.status(404).json({ error: 'Transaction not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;