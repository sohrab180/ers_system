// src/controllers/auth.controller.js
const bcrypt = require('bcryptjs');
const { findUserByEmail, createRefreshToken, deleteRefreshToken, isRefreshTokenValid } = require('../services/auth.service');
const jwtUtil = require('../utils/jwt');
const { pool } = require('../../db');

async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'email & password required' });

  const user = await findUserByEmail(email);
  if (!user || user.is_deleted || !user.is_active) return res.status(401).json({ message: 'Invalid credentials' });

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

  const payload = { user_id: user.id, company_id: user.company_id, role_id: user.role_id };
  const accessToken = jwtUtil.signAccess(payload);
  const refreshToken = jwtUtil.signRefresh(payload);
  // compute expires_at from JWT_REFRESH_EXPIRES (approx) — here set to 7 days
  const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000);
  await createRefreshToken(user.id, refreshToken, expiresAt);

  res.json({
    accessToken,
    refreshToken,
    user: { id: user.id, name: user.name, email: user.email, company_id: user.company_id, role_id: user.role_id }
  });
}

async function refresh(req, res) {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(400).json({ message: 'refreshToken required' });

  try {
    const valid = await isRefreshTokenValid(refreshToken);
    if (!valid) return res.status(401).json({ message: 'Invalid refresh token' });

    const decoded = jwtUtil.verify(refreshToken); // if expired, will throw
    const payload = { user_id: decoded.user_id, company_id: decoded.company_id, role_id: decoded.role_id };
    const accessToken = jwtUtil.signAccess(payload);
    res.json({ accessToken });
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired refresh token' });
  }
}

async function logout(req, res) {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(400).json({ message: 'refreshToken required' });
  try {
    await deleteRefreshToken(refreshToken);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: 'Logout failed' });
  }
}

// Accept invite: token stored in user_invitations. User sets password and becomes active
async function acceptInvite(req, res) {
  const { token, password } = req.body;
  if (!token || !password) return res.status(400).json({ message: 'token & password required' });

  const [rows] = await pool.query('SELECT * FROM user_invitations WHERE token = ? AND is_used = 0 AND expires_at > NOW()', [token]);
  const invite = rows[0];
  if (!invite) return res.status(400).json({ message: 'Invalid or expired invite' });

  // create user record (or if user exists, update)
  const passwordHash = await bcrypt.hash(password, Number(process.env.BCRYPT_SALT_ROUNDS || 10));
  const [existing] = await pool.query('SELECT * FROM users WHERE email = ?', [invite.email]);
  let userId;
  if (existing.length > 0) {
    // update
    await pool.query('UPDATE users SET password = ?, is_active = 1, is_deleted = 0, role_id = ?, updated_at = NOW() WHERE email = ?', [passwordHash, invite.role_id, invite.email]);
    userId = existing[0].id;
  } else {
    const [resIns] = await pool.query('INSERT INTO users (company_id, role_id, name, email, password, created_by) VALUES (?, ?, ?, ?, ?, ?)', [invite.company_id, invite.role_id, invite.name || invite.email, invite.email, passwordHash, null]);
    userId = resIns.insertId;
  }

  await pool.query('UPDATE user_invitations SET is_used = 1 WHERE id = ?', [invite.id]);

  res.json({ ok: true, userId });
}

module.exports = { login, refresh, logout, acceptInvite };
