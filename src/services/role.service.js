// src/services/role.service.js
const { pool } = require('../../db');

async function createRole({ company_id, name, permissions, created_by }) {
  const [res] = await pool.query('INSERT INTO roles (company_id, name, permissions, created_by) VALUES (?, ?, ?, ?)', [company_id, name, JSON.stringify(permissions || {}), created_by]);
  return res.insertId;
}

async function listRoles(company_id) {
  const [rows] = await pool.query('SELECT id, name, permissions, created_at FROM roles WHERE company_id = ?', [company_id]);
  return rows;
}

async function updateRole(id, company_id, payload) {
  const sets = [];
  const params = [];
  if (payload.name !== undefined) { sets.push('name = ?'); params.push(payload.name); }
  if (payload.permissions !== undefined) { sets.push('permissions = ?'); params.push(JSON.stringify(payload.permissions)); }
  if (sets.length === 0) return null;
  params.push(id, company_id);
  await pool.query(`UPDATE roles SET ${sets.join(', ')}, updated_at = NOW() WHERE id = ? AND company_id = ?`, params);
  const [rows] = await pool.query('SELECT id, name, permissions FROM roles WHERE id = ? AND company_id = ?', [id, company_id]);
  return rows[0];
}

async function roleHasUsers(role_id) {
  const [rows] = await pool.query('SELECT COUNT(*) as c FROM users WHERE role_id = ? AND is_deleted = 0', [role_id]);
  return rows[0].c > 0;
}

async function deleteRole(id, company_id) {
  await pool.query('DELETE FROM roles WHERE id = ? AND company_id = ?', [id, company_id]);
  return true;
}

module.exports = { createRole, listRoles, updateRole, roleHasUsers, deleteRole };
