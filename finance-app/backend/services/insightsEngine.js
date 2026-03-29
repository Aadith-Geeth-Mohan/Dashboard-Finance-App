// backend/services/insightsEngine.js
const db = require('../db');

async function overspendingAlerts(userId, month, year) {
  const budgets = await db.all(
    `SELECT b.monthly_limit, b.category_id,
            c.name AS category_name, c.icon, c.color_hex,
            COALESCE(s.spent,0) AS spent
     FROM budgets b
     JOIN categories c ON c.id = b.category_id
     LEFT JOIN (
       SELECT category_id, SUM(amount) AS spent
       FROM transactions
       WHERE user_id=? AND type='expense'
         AND strftime('%m',date)=printf('%02d',?)
         AND strftime('%Y',date)=?
       GROUP BY category_id
     ) s ON s.category_id = b.category_id
     WHERE b.user_id=? AND b.month=? AND b.year=?`,
    [userId, month, String(year), userId, month, year]
  );

  return budgets
    .filter(b => b.spent / b.monthly_limit >= 0.8)
    .map(b => ({
      type: b.spent >= b.monthly_limit ? 'over_budget' : 'near_budget',
      category: b.category_name,
      icon: b.icon,
      color: b.color_hex,
      spent: Number(b.spent),
      limit: Number(b.monthly_limit),
      pct: Math.round(b.spent / b.monthly_limit * 100),
      message: b.spent >= b.monthly_limit
        ? `You've exceeded your ${b.category_name} budget by ${(b.spent - b.monthly_limit).toFixed(0)}`
        : `You've used ${Math.round(b.spent / b.monthly_limit * 100)}% of your ${b.category_name} budget`,
    }));
}

async function spikingCategories(userId, month, year) {
  // Use the selected month's last 4 weeks relative to end of that month
  const endDate   = new Date(year, month, 0); // last day of selected month
  const end       = endDate.toISOString().split('T')[0];
  const w0start   = new Date(year, month - 1, endDate.getDate() - 6).toISOString().split('T')[0];
  const w1start   = new Date(year, month - 1, endDate.getDate() - 13).toISOString().split('T')[0];
  const w2start   = new Date(year, month - 1, endDate.getDate() - 20).toISOString().split('T')[0];
  const w3start   = new Date(year, month - 1, endDate.getDate() - 27).toISOString().split('T')[0];

  const rows = await db.all(
    `SELECT category_id, c.name, c.icon, c.color_hex,
            SUM(CASE WHEN date >= ? AND date <= ? THEN amount ELSE 0 END) AS week0,
            SUM(CASE WHEN date >= ? AND date < ?  THEN amount ELSE 0 END) AS week1,
            SUM(CASE WHEN date >= ? AND date < ?  THEN amount ELSE 0 END) AS week2,
            SUM(CASE WHEN date >= ? AND date < ?  THEN amount ELSE 0 END) AS week3
     FROM transactions t JOIN categories c ON c.id=t.category_id
     WHERE t.user_id=? AND t.type='expense'
       AND t.date >= ? AND t.date <= ?
     GROUP BY category_id`,
    [w0start, end, w1start, w0start, w2start, w1start, w3start, w2start, userId, w3start, end]
  );

  return rows
    .filter(r => {
      const avg = (Number(r.week1) + Number(r.week2) + Number(r.week3)) / 3;
      return avg > 0 && Number(r.week0) > avg * 1.5;
    })
    .map(r => {
      const avg = (Number(r.week1) + Number(r.week2) + Number(r.week3)) / 3;
      return {
        type: 'spike',
        category: r.name,
        icon: r.icon,
        color: r.color_hex,
        thisWeek: Number(r.week0),
        avgWeek: Math.round(avg),
        pct: Math.round((Number(r.week0) / avg - 1) * 100),
        message: `${r.name} spending is up ${Math.round((Number(r.week0)/avg-1)*100)}% vs your usual weekly average`,
      };
    });
}

async function monthEndForecast(userId, month, year) {
  const daysInMonth = new Date(year, month, 0).getDate();
  const today       = new Date();
  const isCurrentMonth = today.getMonth() + 1 === month && today.getFullYear() === year;
  const dayOfMonth  = isCurrentMonth ? today.getDate() : daysInMonth;

  const { total } = await db.get(
    `SELECT COALESCE(SUM(amount),0) AS total FROM transactions
     WHERE user_id=? AND type='expense'
       AND strftime('%m',date)=printf('%02d',?)
       AND strftime('%Y',date)=?`,
    [userId, month, String(year)]
  );

  const dailyRate = Number(total) / dayOfMonth;
  const projected = Math.round(dailyRate * daysInMonth);
  const daysLeft  = daysInMonth - dayOfMonth;

  return {
    type: 'forecast',
    spentSoFar: Number(total),
    dailyRate: Math.round(dailyRate),
    projected,
    daysLeft,
    message: `At your current pace you'll spend ${projected.toLocaleString()} this month`,
  };
}

async function savingSuggestion(userId, month, year) {
  const lastDate  = new Date(year, month - 1, 0);
  const lastMonth = lastDate.getMonth() + 1;
  const lastYear  = lastDate.getFullYear();

  const getTotal = async (m, y) => {
    const { total } = await db.get(
      `SELECT COALESCE(SUM(amount),0) AS total FROM transactions
       WHERE user_id=? AND type='expense'
         AND strftime('%m',date)=printf('%02d',?) AND strftime('%Y',date)=?`,
      [userId, m, String(y)]
    );
    return Number(total);
  };

  const thisTotal = await getTotal(month, year);
  const lastTotal = await getTotal(lastMonth, lastYear);
  const diff      = lastTotal - thisTotal;

  if (diff > 0) {
    return { type: 'saving', message: `You're spending ${diff.toLocaleString()} less than last month — great job!`, diff };
  } else if (diff < 0) {
    return { type: 'warning', message: `You're spending ${Math.abs(diff).toLocaleString()} more than last month`, diff };
  }
  return null;
}

module.exports = { overspendingAlerts, spikingCategories, monthEndForecast, savingSuggestion };