const bcrypt = require('bcryptjs');
const { pool } = require('../../db');

async function initialAdminController(req, res) {
  try {
    const { company_name, admin_name, email, password } = req.body;

    if (!company_name || !admin_name || !email || !password) {
      return res.status(400).json({ message: "All fields required" });
    }

    // Create company
    const [comp] = await pool.query(
      "INSERT INTO companies (name) VALUES (?)",
      [company_name]
    );

    const company_id = comp.insertId;

    // Valid JSON permissions
    const permissions = JSON.stringify([
      "can_create_user",
      "can_update_user",
      "can_delete_user",
      "can_view_user"
    ]);

    // Create CA role
    const [role] = await pool.query(
      "INSERT INTO roles (company_id, name, permissions) VALUES (?, 'CA', ?)",
      [company_id, permissions]
    );

    const role_id = role.insertId;

    // Create admin user
    const passwordHash = await bcrypt.hash(password, 10);

    const [user] = await pool.query(
      "INSERT INTO users (company_id, role_id, name, email, password) VALUES (?, ?, ?, ?, ?)",
      [company_id, role_id, admin_name, email, passwordHash]
    );

    res.json({
      message: "Initial admin created successfully",
      admin_id: user.insertId,
      company_id,
      role_id
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Setup failed" });
  }
}

module.exports = { initialAdminController };
