// backend/routes/goals.js
const express = require('express');
const db      = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// GET /api/goals
router.get('/', async (req, res) => {
  try {
    const rows = await db.all(
      'SELECT * FROM goals WHERE user_id = ? ORDER BY created_at DESC',
      [req.userId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/goals
router.post('/', async (req, res) => {
  try {
    const { name, target, deadline, icon = '🎯', color_hex = '#6366f1' } = req.body;
    if (!name || !target) return res.status(400).json({ error: 'name and target are required' });
    const { lastID } = await db.run(
      'INSERT INTO goals (user_id, name, target, deadline, icon, color_hex) VALUES (?, ?, ?, ?, ?, ?)',
      [req.userId, name, target, deadline || null, icon, color_hex]
    );
    const created = await db.get('SELECT * FROM goals WHERE id = ?', [lastID]);
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/goals/:id/deposit  — add money toward goal
router.patch('/:id/deposit', async (req, res) => {
  try {
    const { amount } = req.body;
    if (!amount || amount <= 0) return res.status(400).json({ error: 'Valid amount required' });
    const goal = await db.get('SELECT * FROM goals WHERE id = ? AND user_id = ?', [req.params.id, req.userId]);
    if (!goal) return res.status(404).json({ error: 'Goal not found' });
    const newSaved = Math.min(Number(goal.saved) + Number(amount), Number(goal.target));
    await db.run('UPDATE goals SET saved = ? WHERE id = ?', [newSaved, req.params.id]);
    const updated = await db.get('SELECT * FROM goals WHERE id = ?', [req.params.id]);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/goals/:id
router.delete('/:id', async (req, res) => {
  try {
    const { changes } = await db.run(
      'DELETE FROM goals WHERE id = ? AND user_id = ?',
      [req.params.id, req.userId]
    );
    if (!changes) return res.status(404).json({ error: 'Goal not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;