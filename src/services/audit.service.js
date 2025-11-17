// src/services/audit.service.js
const { pool } = require('../../db');

async function logAudit({ company_id, user_id, action_type, entity, entity_id, old_data = null, new_data = null }) {
  await pool.query('INSERT INTO audit_logs (company_id, user_id, action_type, entity, entity_id, old_data, new_data) VALUES (?, ?, ?, ?, ?, ?, ?)', [company_id, user_id, action_type, entity, entity_id || null, old_data ? JSON.stringify(old_data) : null, new_data ? JSON.stringify(new_data) : null]);
}

async function getAuditLogs({ company_id, user_id, action_type, date_from, date_to, limit = 100, offset = 0 }) {
  const where = ['company_id = ?'];
  const params = [company_id];
  if (user_id) { where.push('user_id = ?'); params.push(user_id); }
  if (action_type) { where.push('action_type = ?'); params.push(action_type); }
  if (date_from) { where.push('created_at >= ?'); params.push(date_from); }
  if (date_to) { where.push('created_at <= ?'); params.push(date_to); }
  const sql = `SELECT * FROM audit_logs WHERE ${where.join(' AND ')} ORDER BY created_at DESC LIMIT ? OFFSET ?`;
  params.push(Number(limit), Number(offset));
  const [rows] = await pool.query(sql, params);
  return rows;
}

module.exports = { logAudit, getAuditLogs };
