const express = require('express');
const { body, validationResult } = require('express-validator');
const { UserService } = require('../services/services');
const { requireAuth, apiSuccess, apiError } = require('../middleware/auth');
const { stringify } = require('csv-stringify/sync');

const router = express.Router();

// All routes require auth
router.use(requireAuth);

/**
 * GET /api/users — List all users with optional filters
 */
router.get('/', async (req, res) => {
  try {
    const filters = {
      search: req.query.search,
      department: req.query.department,
      group: req.query.group,
      is_locked: req.query.is_locked !== undefined ? req.query.is_locked === 'true' : undefined,
      is_enabled: req.query.is_enabled !== undefined ? req.query.is_enabled === 'true' : undefined,
    };
    const users = await UserService.getAll(filters);
    return apiSuccess(res, { users, total: users.length });
  } catch (err) {
    console.error('[Users] getAll error:', err);
    return apiError(res, 'Failed to fetch users', 500, err.message);
  }
});

/**
 * GET /api/users/stats
 */
router.get('/stats', async (req, res) => {
  try {
    const stats = await UserService.getStats();
    return apiSuccess(res, stats);
  } catch (err) {
    return apiError(res, 'Failed to fetch stats', 500, err.message);
  }
});

/**
 * GET /api/users/departments
 */
router.get('/departments', async (req, res) => {
  try {
    const departments = await UserService.getDepartments();
    return apiSuccess(res, departments);
  } catch (err) {
    return apiError(res, 'Failed to fetch departments', 500);
  }
});

/**
 * GET /api/users/groups
 */
router.get('/groups', async (req, res) => {
  try {
    const groups = await UserService.getGroups();
    return apiSuccess(res, groups);
  } catch (err) {
    return apiError(res, 'Failed to fetch groups', 500);
  }
});

/**
 * GET /api/users/export — Export as CSV
 */
router.get('/export', async (req, res) => {
  try {
    const filters = {
      search: req.query.search,
      department: req.query.department,
    };
    const users = await UserService.getAll(filters);

    const csvData = stringify(users, {
      header: true,
      columns: ['id', 'username', 'display_name', 'email', 'department', 'title',
                 'is_locked', 'is_enabled', 'last_logon', 'bad_pwd_count', 'created_at'],
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="users_export_${Date.now()}.csv"`);
    return res.send(csvData);
  } catch (err) {
    return apiError(res, 'Export failed', 500, err.message);
  }
});

/**
 * GET /api/users/:username
 */
router.get('/:username', async (req, res) => {
  try {
    const user = await UserService.getById(req.params.username);
    if (!user) return apiError(res, 'User not found', 404);
    return apiSuccess(res, user);
  } catch (err) {
    return apiError(res, 'Failed to fetch user', 500, err.message);
  }
});

/**
 * POST /api/users/create
 */
router.post('/create', [
  body('username').trim().notEmpty().matches(/^[a-zA-Z0-9._-]+$/).withMessage('Invalid username format'),
  body('displayName').trim().notEmpty().withMessage('Display name is required'),
  body('email').isEmail().withMessage('Valid email required'),
  body('department').trim().notEmpty().withMessage('Department is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return apiError(res, 'Validation failed', 400, errors.array());
  }

  try {
    const existing = await UserService.getById(req.body.username);
    if (existing) return apiError(res, 'Username already exists', 409);

    const result = await UserService.create(req.body, req.user.username);
    return apiSuccess(res, result, 'User created successfully', 201);
  } catch (err) {
    console.error('[Users] create error:', err);
    return apiError(res, 'Failed to create user', 500, err.message);
  }
});

/**
 * POST /api/users/:username/unlock
 */
router.post('/:username/unlock', async (req, res) => {
  try {
    const user = await UserService.getById(req.params.username);
    if (!user) return apiError(res, 'User not found', 404);

    const result = await UserService.unlock(req.params.username, req.user.username);
    return apiSuccess(res, result, 'Account unlocked successfully');
  } catch (err) {
    return apiError(res, 'Failed to unlock account', 500, err.message);
  }
});

/**
 * POST /api/users/:username/reset-password
 */
router.post('/:username/reset-password', [
  body('newPassword').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return apiError(res, 'Validation failed', 400, errors.array());
  }

  try {
    const user = await UserService.getById(req.params.username);
    if (!user) return apiError(res, 'User not found', 404);

    const result = await UserService.resetPassword(req.params.username, req.body.newPassword, req.user.username);
    return apiSuccess(res, result, 'Password reset successfully');
  } catch (err) {
    return apiError(res, 'Failed to reset password', 500, err.message);
  }
});

/**
 * DELETE /api/users/:username
 */
router.delete('/:username', async (req, res) => {
  try {
    const user = await UserService.getById(req.params.username);
    if (!user) return apiError(res, 'User not found', 404);

    await UserService.delete(req.params.username, req.user.username);
    return apiSuccess(res, null, 'User deleted successfully');
  } catch (err) {
    return apiError(res, 'Failed to delete user', 500, err.message);
  }
});

/**
 * PATCH /api/users/:username — Update user info
 */
router.patch('/:username', [
  body('displayName').optional().trim().notEmpty(),
  body('email').optional().isEmail(),
  body('department').optional().trim().notEmpty(),
  body('title').optional().trim(),
  body('groups').optional().trim(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return apiError(res, 'Validation failed', 400, errors.array());
  }

  try {
    const user = await UserService.getById(req.params.username);
    if (!user) return apiError(res, 'User not found', 404);

    const result = await UserService.update(req.params.username, req.body, req.user.username);
    return apiSuccess(res, result, 'User updated successfully');
  } catch (err) {
    return apiError(res, 'Failed to update user', 500, err.message);
  }
});

module.exports = router;
