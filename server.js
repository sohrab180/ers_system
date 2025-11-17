// server.js
require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { test } = require('./db');

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

const rateLimiter = require('./src/middlewares/rateLimit.middleware');
const authMiddleware = require('./src/middlewares/auth.middleware');
const rbac = require('./src/middlewares/rbac.middleware');
const companyMiddleware = require('./src/middlewares/company.middleware');

const authController = require('./src/controllers/auth.controller');
const usersController = require('./src/controllers/users.controller');
const rolesController = require('./src/controllers/roles.controller');
const auditController = require('./src/controllers/audit.controller');
const { initialAdminController } = require('./src/controllers/adminRegistration.controller');


(async () => {
  await test();

  // health
  app.get('/', (req, res) => res.json({ ok: true }));
app.post('/setup/initial-admin', initialAdminController);
  // Auth routes (rate-limited)
  app.post('/auth/login', rateLimiter, authController.login);
  app.post('/auth/refresh', rateLimiter, authController.refresh);
  app.post('/auth/logout', rateLimiter, authController.logout);
  app.post('/auth/accept-invite', rateLimiter, authController.acceptInvite);

  // Protected routes
  app.use(authMiddleware);

  

  // Users
  // CA only: create (permission: can_create_user)
  app.post('/users', rbac('can_create_user'), usersController.createUserController);
  // all users in company: list
  app.get('/users', usersController.listUsersController);
  // get current user
  app.get('/me', usersController.getMeController);
  // CA only update / delete — companyMiddleware ensures :id belongs to same company
  app.patch('/users/:id', companyMiddleware, rbac('can_update_user'), usersController.updateUserController);
  app.delete('/users/:id', companyMiddleware, rbac('can_delete_user'), usersController.deleteUserController);

  // Roles
  app.post('/roles', rbac('can_manage_roles'), rolesController.createRoleController);
  app.get('/roles', rolesController.listRolesController);
  app.patch('/roles/:id', rbac('can_manage_roles'), rolesController.updateRoleController);
  app.delete('/roles/:id', rbac('can_manage_roles'), rolesController.deleteRoleController);

  // Audit logs (CA only: can_view_audit_logs)
  app.get('/audit-logs', rbac('can_view_audit_logs'), auditController.listAuditLogs);

  const PORT = process.env.PORT || 4000;
  app.listen(PORT, () => console.log('🚀 Server running on port', PORT));
})();
