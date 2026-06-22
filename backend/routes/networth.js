// backend/routes/networth.js
const express = require('express');
const db      = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// GET /api/networth
router.get('/', async (req, res) => {
  try {
    const items = await db.all(
      'SELECT * FROM net_worth_items WHERE user_id = ? ORDER BY type, created_at DESC',
      [req.userId]
    );
    const totalAssets      = items.filter(i => i.type === 'asset').reduce((s, i) => s + Number(i.value), 0);
    const totalLiabilities = items.filter(i => i.type === 'liability').reduce((s, i) => s + Number(i.value), 0);
    res.json({ items, totalAssets, totalLiabilities, netWorth: totalAssets - totalLiabilities });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/networth
router.post('/', async (req, res) => {
  try {
    const { name, type, value, category = 'Other', icon = '💰' } = req.body;
    if (!name || !type || !value) return res.status(400).json({ error: 'name, type and value are required' });
    const { lastID } = await db.run(
      'INSERT INTO net_worth_items (user_id, name, type, value, category, icon) VALUES (?, ?, ?, ?, ?, ?)',
      [req.userId, name, type, value, category, icon]
    );
    const created = await db.get('SELECT * FROM net_worth_items WHERE id = ?', [lastID]);
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/networth/:id
router.put('/:id', async (req, res) => {
  try {
    const { name, type, value, category, icon } = req.body;
    const existing = await db.get('SELECT id FROM net_worth_items WHERE id = ? AND user_id = ?', [req.params.id, req.userId]);
    if (!existing) return res.status(404).json({ error: 'Item not found' });
    await db.run(
      'UPDATE net_worth_items SET name=?, type=?, value=?, category=?, icon=? WHERE id=?',
      [name, type, value, category, icon, req.params.id]
    );
    const updated = await db.get('SELECT * FROM net_worth_items WHERE id = ?', [req.params.id]);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/networth/:id
router.delete('/:id', async (req, res) => {
  try {
    const { changes } = await db.run(
      'DELETE FROM net_worth_items WHERE id = ? AND user_id = ?',
      [req.params.id, req.userId]
    );
    if (!changes) return res.status(404).json({ error: 'Item not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;