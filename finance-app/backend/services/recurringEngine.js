// backend/services/recurringEngine.js
const db = require('../db');

async function processRecurring() {
  const today = new Date().toISOString().split('T')[0];

  // Find all recurring transactions due today or overdue
  const due = await db.all(
    `SELECT * FROM transactions
     WHERE is_recurring = 1
       AND next_recur_date IS NOT NULL
       AND next_recur_date <= ?`,
    [today]
  );

  const created = [];

  for (const tx of due) {
    // Create a new transaction as a copy
    const { lastID } = await db.run(
      `INSERT INTO transactions
        (user_id, category_id, amount, type, description, merchant, date, is_recurring, recurring_interval, recurring_notify, next_recur_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
      [
        tx.user_id,
        tx.category_id,
        tx.amount,
        tx.type,
        tx.description,
        tx.merchant,
        today,
        tx.recurring_interval,
        tx.recurring_notify,
        getNextDate(today, tx.recurring_interval),
      ]
    );

    // Update the original transaction's next_recur_date
    await db.run(
      `UPDATE transactions SET next_recur_date = ? WHERE id = ?`,
      [getNextDate(today, tx.recurring_interval), tx.id]
    );

    created.push({ id: lastID, description: tx.description, amount: tx.amount, notify: tx.recurring_notify });
  }

  return created;
}

function getNextDate(fromDate, interval) {
  const d = new Date(fromDate);
  if (interval === 'monthly') {
    d.setMonth(d.getMonth() + 1);
  } else if (interval === 'yearly') {
    d.setFullYear(d.getFullYear() + 1);
  } else if (interval === 'weekly') {
    d.setDate(d.getDate() + 7);
  } else if (interval === 'daily') {
    d.setDate(d.getDate() + 1);
  }
  return d.toISOString().split('T')[0];
}

module.exports = { processRecurring };