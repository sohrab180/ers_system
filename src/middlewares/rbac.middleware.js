// src/middlewares/rbac.middleware.js
const { pool } = require('../../db');

module.exports = function (permissionKey) {
  return async (req, res, next) => {
    try {
      const roleId = req.user.role_id;
      if (!roleId) return res.status(403).json({ message: 'No role assigned' });

      const [rows] = await pool.query('SELECT permissions, company_id FROM roles WHERE id = ?', [roleId]);
      const role = rows[0];
      if (!role || role.company_id !== req.user.company_id) return res.status(403).json({ message: 'Role not found' });

      const perms = role.permissions || {};
      // mysql2 returns JSON as JS object for JSON column
      if (perms[permissionKey]) return next();
      return res.status(403).json({ message: 'Forbidden: permission denied' });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ message: 'RBAC check failed' });
    }
  };
};
