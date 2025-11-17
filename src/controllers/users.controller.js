// src/controllers/users.controller.js
const bcrypt = require('bcryptjs');
const { createUser, getUsers, getUserById, updateUser, softDeleteUser } = require('../services/user.service');
const { pool } = require('../../db');
const { logAudit } = require('../services/audit.service');

async function createUserController(req, res) {
  // Only CA has permission; RBAC middleware should be applied on route
  try {
    const company_id = req.user.company_id;
    const created_by = req.user.id;
    const { name, email, password, role_id } = req.body;
    if (!email || !password || !role_id) return res.status(400).json({ message: 'email, password, role_id required' });

    // ensure role belongs to company
    const [roleRows] = await pool.query('SELECT * FROM roles WHERE id = ? AND company_id = ?', [role_id, company_id]);
    if (!roleRows[0]) return res.status(400).json({ message: 'role not found in your company' });

    const passwordHash = await bcrypt.hash(password, Number(process.env.BCRYPT_SALT_ROUNDS || 10));
    const userId = await createUser({ company_id, role_id, name, email, passwordHash, created_by });

    // audit
    await logAudit({ company_id, user_id: created_by, action_type: 'CREATE_USER', entity: 'users', entity_id: userId, old_data: null, new_data: { name, email, role_id } });

    res.status(201).json({ id: userId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Create user failed' });
  }
}

async function listUsersController(req, res) {
  try {
    const company_id = req.user.company_id;
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 10);
    const search = req.query.search || '';
    const sortBy = req.query.sortBy || 'created_at';
    const order = (req.query.order || 'DESC').toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const result = await getUsers({ company_id, page, limit, search, sortBy, order });
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'List users failed' });
  }
}

async function getMeController(req, res) {
  const user = await getUserById(req.user.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json(user);
}

async function updateUserController(req, res) {
  try {
    const id = Number(req.params.id);
    // ensure same company — apply company.middleware on route
    const payload = req.body;
    if (payload.role_id) {
      // ensure role belongs to same company
      const [roleRows] = await pool.query('SELECT * FROM roles WHERE id = ? AND company_id = ?', [payload.role_id, req.user.company_id]);
      if (!roleRows[0]) return res.status(400).json({ message: 'role not found in your company' });
    }
    payload.updated_by = req.user.id;
    const oldUser = await getUserById(id);
    const updated = await updateUser(id, payload);

    await logAudit({ company_id: req.user.company_id, user_id: req.user.id, action_type: 'UPDATE_USER', entity: 'users', entity_id: id, old_data: oldUser || null, new_data: updated || null });

    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Update user failed' });
  }
}

async function deleteUserController(req, res) {
  try {
    const id = Number(req.params.id);
    await softDeleteUser(id, req.user.id);
    await logAudit({ company_id: req.user.company_id, user_id: req.user.id, action_type: 'DELETE_USER', entity: 'users', entity_id: id, old_data: null, new_data: null });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Delete user failed' });
  }
}

module.exports = { createUserController, listUsersController, getMeController, updateUserController, deleteUserController };
