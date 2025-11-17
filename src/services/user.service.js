// src/services/user.service.js
const { pool } = require('../../db');

async function createUser({ company_id, role_id, name, email, passwordHash, created_by }) {
  const [res] = await pool.query('INSERT INTO users (company_id, role_id, name, email, password, created_by) VALUES (?, ?, ?, ?, ?, ?)', [company_id, role_id, name, email, passwordHash, created_by]);
  return res.insertId;
}

async function getUsers({ company_id, page = 1, limit = 10, search = '', sortBy = 'created_at', order = 'DESC' }) {
  const offset = (page - 1) * limit;
  const searchClause = search ? `AND (name LIKE ? OR email LIKE ?)` : '';
  const params = search ? [`%${search}%`, `%${search}%`, company_id, limit, offset] : [company_id, limit, offset];

  const sql = `SELECT id, name, email, role_id, is_active, is_deleted, created_at FROM users WHERE company_id = ? AND is_deleted = 0 ${searchClause} ORDER BY ${sortBy} ${order} LIMIT ? OFFSET ?`;
  const [rows] = await pool.query(sql, params);
  const [[{ count = 0 } = {}] ] = await pool.query('SELECT COUNT(*) as count FROM users WHERE company_id = ? AND is_deleted = 0 ' + (search ? 'AND (name LIKE ? OR email LIKE ?)' : ''), params.slice(0, search ? 3 : 1));
  return { rows, total: count };
}

async function getUserById(id) {
  const [rows] = await pool.query('SELECT id, company_id, role_id, name, email, is_active, is_deleted, created_at FROM users WHERE id = ?', [id]);
  return rows[0];
}

async function updateUser(id, payload) {
  // payload may contain name, role_id, is_active, updated_by
  const sets = [];
  const params = [];
  for (const key of ['name', 'role_id', 'is_active', 'is_deleted', 'updated_by']) {
    if (payload[key] !== undefined) {
      sets.push(`${key} = ?`);
      params.push(payload[key]);
    }
  }
  if (sets.length === 0) return null;
  params.push(id);
  const sql = `UPDATE users SET ${sets.join(', ')}, updated_at = NOW() WHERE id = ?`;
  await pool.query(sql, params);
  return await getUserById(id);
}

async function softDeleteUser(id, updated_by) {
  await pool.query('UPDATE users SET is_deleted = 1, is_active = 0, updated_by = ?, updated_at = NOW() WHERE id = ?', [updated_by, id]);
  return true;
}

module.exports = { createUser, getUsers, getUserById, updateUser, softDeleteUser };
