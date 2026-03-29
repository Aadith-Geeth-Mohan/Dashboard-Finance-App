// backend/services/categorizer.js
// Rule-based auto-categoriser.
// Maps keywords in description/merchant → category name → category id in DB.

const db = require('../db');

// ─── Keyword → Category name map ─────────────────────────────────────────────
const RULES = [
  { keywords: ['swiggy','zomato','mcdonalds','kfc','dominos','pizza','burger','cafe','restaurant','bistro','dhaba','hotel food','eatery','diner','dunkin','starbucks','chai','bakery'], category: 'Food & Dining' },
  { keywords: ['uber','ola','rapido','auto','rickshaw','bus','metro','train','irctc','petrol','diesel','fuel','parking','toll','cab','taxi','flight','air asia','indigo','spicejet','makemytrip'], category: 'Transport' },
  { keywords: ['amazon','flipkart','myntra','ajio','meesho','nykaa','h&m','zara','shopping','mall','market','store','retail'], category: 'Shopping' },
  { keywords: ['rent','landlord','house','apartment','flat','pg','hostel','maintenance','society'], category: 'Housing & Rent' },
  { keywords: ['apollo','medplus','pharmacy','hospital','clinic','doctor','medicine','healthkart','lab','test','pathology','dentist','eye','optical'], category: 'Health' },
  { keywords: ['netflix','prime','hotstar','youtube','spotify','bookmyshow','movie','cinema','game','gaming','concert','event','subscription'], category: 'Entertainment' },
  { keywords: ['udemy','coursera','college','school','tuition','books','stationery','education','fees','exam','coaching'], category: 'Education' },
  { keywords: ['electricity','water','wifi','broadband','jio','airtel','vi','bsnl','gas','lpg','insurance','emi'], category: 'Utilities' },
  { keywords: ['salary','stipend','paycheck','payroll','income','bonus','freelance','payment received','refund','cashback','dividend'], category: 'Salary / Income' },
  { keywords: ['fd','sip','investment','mutual fund','stocks','zerodha','groww','savings transfer'], category: 'Savings' },
];

// ─── Match description/merchant against rules ─────────────────────────────────
function matchCategory(description = '', merchant = '') {
  const text = `${description} ${merchant}`.toLowerCase();
  for (const rule of RULES) {
    if (rule.keywords.some(kw => text.includes(kw))) {
      return rule.category;
    }
  }
  return 'Other';
}

// ─── Look up category id in DB, fallback to 'Other' ──────────────────────────
async function autoCategory(description, merchant, userId) {
  const categoryName = matchCategory(description, merchant);
  const row = await db.get(
    `SELECT id FROM categories
     WHERE name = ? AND (user_id IS NULL OR user_id = ?)
     LIMIT 1`,
    [categoryName, userId]
  );
  if (row) return row.id;
  // Fallback to 'Other'
  const other = await db.get(`SELECT id FROM categories WHERE name = 'Other' AND user_id IS NULL LIMIT 1`);
  return other?.id || null;
}

module.exports = { autoCategory, matchCategory };
