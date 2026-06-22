// backend/server.js
require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const initDB  = require('./db/init');
const cron    = require('node-cron');
const { processRecurring } = require('./services/recurringEngine');

const authRoutes        = require('./routes/auth');
const transactionRoutes = require('./routes/transactions');
const categoryRoutes    = require('./routes/categories');
const analyticsRoutes   = require('./routes/analytics');
const insightRoutes     = require('./routes/insights');
const budgetRoutes      = require('./routes/budgets');
const goalRoutes        = require('./routes/goals');
const networthRoutes    = require('./routes/networth');

const app  = express();
const PORT = process.env.PORT || 5000;

// ─── Middleware ───────────────────────────────────────────────────────────────
// Normalise CLIENT_URL: strip trailing slashes, ensure https:// prefix if missing
const rawOrigin = process.env.CLIENT_URL || 'http://localhost:3000';
const allowedOrigin = rawOrigin
  .split(',')
  .map(o => {
    o = o.trim().replace(/\/+$/, '');           // trim & strip trailing slash
    if (o && !o.startsWith('http')) o = 'https://' + o;  // add scheme if missing
    return o;
  })
  .filter(Boolean);

app.use(cors({
  origin: (origin, cb) => {
    // allow server-to-server (no origin) and any listed origin
    if (!origin || allowedOrigin.includes(origin)) return cb(null, true);
    cb(new Error(`CORS: origin ${origin} not allowed`));
  },
  credentials: true,
}));
app.use(express.json());

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/auth',         authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/categories',   categoryRoutes);
app.use('/api/analytics',    analyticsRoutes);
app.use('/api/insights',     insightRoutes);
app.use('/api/budgets',      budgetRoutes);
app.use('/api/goals',        goalRoutes);
app.use('/api/networth',     networthRoutes);

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/api/health', (_, res) => res.json({ status: 'ok', time: new Date() }));

// ─── Global error handler ─────────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

// ─── Boot ─────────────────────────────────────────────────────────────────────
(async () => {
  await initDB();
  app.listen(PORT, () => console.log(`🚀  Finance API running on http://localhost:${PORT}`));

  // Run every day at midnight
  cron.schedule('0 0 * * *', async () => {
    console.log('⏰ Processing recurring transactions...');
    const created = await processRecurring();
    console.log(`✅ Created ${created.length} recurring transactions`);
  });
})();