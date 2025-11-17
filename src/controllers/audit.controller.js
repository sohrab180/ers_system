// src/controllers/audit.controller.js
const { getAuditLogs } = require('../services/auth.controller');

async function listAuditLogs(req, res) {
  try {
    const company_id = req.user.company_id;
    const { user_id, action_type, date_from, date_to, page = 1, limit = 100 } = req.query;
    const offset = (page - 1) * limit;
    const rows = await getAuditLogs({ company_id, user_id, action_type, date_from, date_to, limit, offset });
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Get audit logs failed' });
  }
}

module.exports = { listAuditLogs };
