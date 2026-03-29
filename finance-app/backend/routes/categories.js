// backend/routes/categories.js
const express  = require('express');
const db       = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// GET /api/categories — global + user's custom
router.get('/', async (req, res) => {
  try {
    const rows = await db.all(
      'SELECT * FROM categories WHERE user_id IS NULL OR user_id = ? ORDER BY name',
      [req.userId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/categories — create custom category
router.post('/', async (req, res) => {
  try {
    const { name, icon = '📌', color_hex = '#94a3b8' } = req.body;
    if (!name) return res.status(400).json({ error: 'name is required' });
    const { lastID } = await db.run(
      'INSERT INTO categories (name, icon, color_hex, user_id) VALUES (?, ?, ?, ?)',
      [name, icon, color_hex, req.userId]
    );
    const created = await db.get('SELECT * FROM categories WHERE id = ?', [lastID]);
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/categories/:id — only user's own
router.delete('/:id', async (req, res) => {
  try {
    const { changes } = await db.run(
      'DELETE FROM categories WHERE id = ? AND user_id = ?',
      [req.params.id, req.userId]
    );
    if (!changes) return res.status(404).json({ error: 'Category not found or is a default' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
