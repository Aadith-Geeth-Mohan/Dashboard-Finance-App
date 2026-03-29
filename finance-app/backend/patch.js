const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'routes', 'transactions.js');
let content = fs.readFileSync(filePath, 'utf8');

if (content.includes('search/global')) {
  console.log('Route already exists!');
  process.exit(0);
}

const newRoute = `
// GET /api/transactions/search/global
router.get('/search/global', async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.json([]);
    const rows = await db.all(
      \`SELECT t.id, t.date, t.description, t.merchant, t.type, t.amount,
              c.name AS category_name, c.icon AS category_icon, c.color_hex
       FROM transactions t
       LEFT JOIN categories c ON t.category_id = c.id
       WHERE t.user_id = ?
         AND (t.description LIKE ? OR t.merchant LIKE ? OR c.name LIKE ?)
       ORDER BY t.date DESC LIMIT 8\`,
      [req.userId, \`%\${q}%\`, \`%\${q}%\`, \`%\${q}%\`]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

`;

content = content.replace('// GET /api/transactions/:id', newRoute + '// GET /api/transactions/:id');
fs.writeFileSync(filePath, content);
console.log('Done! Contains route:', content.includes('search/global'));