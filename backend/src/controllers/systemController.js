const express = require('express');
const { SystemService } = require('../services/services');
const { requireAuth } = require('../middleware/auth');
const { apiSuccess, apiError } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/system/services
 */
router.get('/services', requireAuth, async (req, res) => {
  try {
    const result = await SystemService.getServices();
    if (result.success) {
      return apiSuccess(res, result.data);
    }
    return apiError(res, result.error || 'Failed to fetch services');
  } catch (err) {
    return apiError(res, err.message);
  }
});

/**
 * POST /api/system/services/control
 */
router.post('/services/control', requireAuth, async (req, res) => {
  try {
    const { name, action } = req.body;
    if (!name || !action) {
      return apiError(res, 'Missing name or action', 400);
    }
    const result = await SystemService.controlService(name, action, req.user.username);
    if (result.success) {
      return apiSuccess(res, null, `Service ${action}ed successfully`);
    }
    return apiError(res, result.error || `Failed to ${action} service`);
  } catch (err) {
    return apiError(res, err.message);
  }
});

module.exports = router;
