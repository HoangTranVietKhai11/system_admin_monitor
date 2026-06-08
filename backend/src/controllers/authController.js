const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const { AdminAccountRepository, AdminActionRepository } = require('../repositories/repositories');
const { signToken, apiSuccess, apiError } = require('../middleware/auth');

const router = express.Router();

/**
 * POST /api/auth/login
 */
router.post('/login', [
  body('username').trim().notEmpty().withMessage('Username is required'),
  body('password').notEmpty().withMessage('Password is required'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return apiError(res, 'Validation failed', 400, errors.array());
  }

  try {
    const { username, password } = req.body;
    const account = await AdminAccountRepository.findByUsername(username);

    if (!account) {
      return apiError(res, 'Invalid credentials', 401);
    }

    const isValid = await bcrypt.compare(password, account.password_hash);
    if (!isValid) {
      await AdminActionRepository.log({
        actionType: 'LOGIN_FAILED',
        adminUsername: username,
        details: `Failed login attempt for ${username}`,
        isSuccess: false,
      });
      return apiError(res, 'Invalid credentials', 401);
    }

    await AdminAccountRepository.updateLastLogin(username);
    await AdminActionRepository.log({
      actionType: 'LOGIN',
      adminUsername: username,
      details: `Admin ${username} logged in`,
      isSuccess: true,
    });

    const token = signToken({
      id: account.id,
      username: account.username,
      displayName: account.display_name,
      role: account.role,
    });

    return apiSuccess(res, {
      token,
      user: {
        id: account.id,
        username: account.username,
        displayName: account.display_name,
        role: account.role,
        lastLogin: account.last_login,
      },
    }, 'Login successful');
  } catch (err) {
    console.error('[Auth Error]', err);
    return apiError(res, 'Login failed', 500, err.message);
  }
});

/**
 * GET /api/auth/me
 */
const { requireAuth } = require('../middleware/auth');
router.get('/me', requireAuth, async (req, res) => {
  try {
    const account = await AdminAccountRepository.findByUsername(req.user.username);
    if (!account) return apiError(res, 'User not found', 404);
    return apiSuccess(res, {
      id: account.id,
      username: account.username,
      displayName: account.display_name,
      role: account.role,
      lastLogin: account.last_login,
    });
  } catch (err) {
    return apiError(res, 'Server error', 500, err.message);
  }
});

module.exports = router;
