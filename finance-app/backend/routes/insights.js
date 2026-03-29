// backend/routes/insights.js
const express = require('express');
const { authenticate } = require('../middleware/auth');
const {
  overspendingAlerts,
  spikingCategories,
  monthEndForecast,
  savingSuggestion,
} = require('../services/insightsEngine');

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const now   = new Date();
    const month = Number(req.query.month || now.getMonth() + 1);
    const year  = Number(req.query.year  || now.getFullYear());

    const [alerts, spikes, forecast, saving] = await Promise.all([
      overspendingAlerts(req.userId, month, year),
      spikingCategories(req.userId, month, year),
      monthEndForecast(req.userId, month, year),
      savingSuggestion(req.userId, month, year),
    ]);

    const insights = [...alerts, ...spikes, forecast, saving].filter(Boolean);
    res.json({ insights, count: insights.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;