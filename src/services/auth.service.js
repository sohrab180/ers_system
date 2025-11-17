// src/services/auth.service.js
const { pool } = require('../../db');
const bcrypt = require('bcryptjs');
const jwtUtil = require('../utils/jwt');

async function findUserByEmail(email) {
  const [rows] = await pool.query('SELECT * FROM users WHERE email = ? AND is_deleted = 0', [email]);
  return rows[0];
}

async function createRefreshToken(userId, token, expiresAt) {
  await pool.query('INSERT INTO refresh_tokens (user_id, token, is_blacklisted, expires_at) VALUES (?, ?, 0, ?)', [userId, token, expiresAt]);
}

async function deleteRefreshToken(token) {
  await pool.query('DELETE FROM refresh_tokens WHERE token = ?', [token]);
}

async function isRefreshTokenValid(token) {
  const [rows] = await pool.query('SELECT * FROM refresh_tokens WHERE token = ? AND is_blacklisted = 0 AND expires_at > NOW()', [token]);
  return rows.length > 0 ? rows[0] : null;
}

module.exports = { findUserByEmail, createRefreshToken, deleteRefreshToken, isRefreshTokenValid };
