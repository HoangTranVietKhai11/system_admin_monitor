const express = require('express');
const { AlertService } = require('../services/services');
const { requireAuth, apiSuccess, apiError } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

/**
 * GET /api/alerts — All alerts (filter: ?resolved=false)
 */
router.get('/', async (req, res) => {
  try {
    const filters = {
      is_resolved: req.query.resolved !== undefined ? req.query.resolved === 'true' : undefined,
      severity: req.query.severity,
    };
    const alerts = await AlertService.getAll(filters);
    return apiSuccess(res, { alerts, total: alerts.length });
  } catch (err) {
    return apiError(res, 'Failed to fetch alerts', 500, err.message);
  }
});

/**
 * GET /api/alerts/unresolved — For dashboard badge count
 */
router.get('/unresolved', async (req, res) => {
  try {
    const alerts = await AlertService.getUnresolved();
    return apiSuccess(res, { alerts, count: alerts.length });
  } catch (err) {
    return apiError(res, 'Failed to fetch unresolved alerts', 500, err.message);
  }
});

/**
 * POST /api/alerts/:id/resolve
 */
router.post('/:id/resolve', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return apiError(res, 'Invalid alert ID', 400);
    await AlertService.resolve(id, req.user.username);
    return apiSuccess(res, null, 'Alert resolved successfully');
  } catch (err) {
    return apiError(res, 'Failed to resolve alert', 500, err.message);
  }
});

/**
 * POST /api/alerts/run-detection — Manual trigger detection
 */
router.post('/run-detection', async (req, res) => {
  try {
    await AlertService.runDetection();
    return apiSuccess(res, null, 'Detection scan completed');
  } catch (err) {
    return apiError(res, 'Detection failed', 500, err.message);
  }
});

/**
 * POST /api/alerts/test-telegram
 */
router.post('/test-telegram', async (req, res) => {
  try {
    const result = await AlertService.testTelegram(req.user.username);
    return apiSuccess(res, result);
  } catch (err) {
    return apiError(res, 'Test failed', 500, err.message);
  }
});

module.exports = router;
