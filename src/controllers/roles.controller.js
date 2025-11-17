// src/controllers/roles.controller.js
const { createRole, listRoles, updateRole, roleHasUsers, deleteRole } = require('../services/role.service');
const { logAudit } = require('../services/audit.service');

async function createRoleController(req, res) {
  try {
    const company_id = req.user.company_id;
    const created_by = req.user.id;
    const { name, permissions } = req.body;
    const id = await createRole({ company_id, name, permissions, created_by });
    await logAudit({ company_id, user_id: created_by, action_type: 'CREATE_ROLE', entity: 'roles', entity_id: id, old_data: null, new_data: { name, permissions }});
    res.status(201).json({ id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Create role failed' });
  }
}

async function listRolesController(req, res) {
  try {
    const company_id = req.user.company_id;
    const rows = await listRoles(company_id);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'List roles failed' });
  }
}

async function updateRoleController(req, res) {
  try {
    const id = Number(req.params.id);
    const company_id = req.user.company_id;
    const updated = await updateRole(id, company_id, req.body);
    await logAudit({ company_id, user_id: req.user.id, action_type: 'UPDATE_ROLE', entity: 'roles', entity_id: id, old_data: null, new_data: req.body });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Update role failed' });
  }
}

async function deleteRoleController(req, res) {
  try {
    const id = Number(req.params.id);
    const company_id = req.user.company_id;
    const hasUsers = await roleHasUsers(id);
    if (hasUsers) return res.status(400).json({ message: 'Role assigned to users; cannot delete' });
    await deleteRole(id, company_id);
    await logAudit({ company_id, user_id: req.user.id, action_type: 'DELETE_ROLE', entity: 'roles', entity_id: id, old_data: null, new_data: null });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Delete role failed' });
  }
}

module.exports = { createRoleController, listRolesController, updateRoleController, deleteRoleController };
