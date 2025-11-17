// src/middlewares/auth.middleware.js
const jwtUtil = require('../utils/jwt');
const { pool } = require('../../db');

module.exports = async function (req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ message: 'Missing Authorization header' });
  const token = header.replace('Bearer ', '').trim();
  try {
    const decoded = jwtUtil.verify(token);
    // attach minimal user info to req
    req.user = {
      id: decoded.user_id,
      company_id: decoded.company_id,
      role_id: decoded.role_id
    };
    // optionally fetch role permissions once used in rbac middleware
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};
