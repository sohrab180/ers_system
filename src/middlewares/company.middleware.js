// src/middlewares/company.middleware.js
const { pool } = require('../../db');

module.exports = async function (req, res, next) {
  const targetId = req.params.id;
  if (!targetId) return next();
  try {
    const [rows] = await pool.query('SELECT company_id FROM users WHERE id = ?', [targetId]);
    const target = rows[0];
    if (!target) return res.status(404).json({ message: 'Not found' });
    if (target.company_id !== req.user.company_id) return res.status(404).json({ message: 'Not found' });
    next();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Company check failed' });
  }
};
