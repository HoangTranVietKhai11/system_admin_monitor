const express = require('express');
const { AdminActionRepository } = require('../repositories/repositories');
const { requireAuth, apiSuccess, apiError } = require('../middleware/auth');
const { query } = require('../database/db');

const router = express.Router();
router.use(requireAuth);

/**
 * GET /api/admin/actions — Admin audit trail
 */
router.get('/actions', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const actions = await AdminActionRepository.findAll(limit);
    return apiSuccess(res, { actions, total: actions.length });
  } catch (err) {
    return apiError(res, 'Failed to fetch admin actions', 500, err.message);
  }
});

/**
 * GET /api/admin/health — System health check
 */
router.get('/health', async (req, res) => {
  try {
    const userRes = await query('SELECT COUNT(*) as c FROM ad_users');
    const eventRes = await query('SELECT COUNT(*) as c FROM security_events');
    const alertRes = await query('SELECT COUNT(*) as c FROM security_alerts WHERE is_resolved = 0');

    return apiSuccess(res, {
      status: 'healthy',
      database: 'connected',
      adConnection: 'agent_mode',
      stats: { 
        users: parseInt(userRes.rows[0].c), 
        events: parseInt(eventRes.rows[0].c), 
        activeAlerts: parseInt(alertRes.rows[0].c) 
      },
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return apiError(res, 'Health check failed', 500, err.message);
  }
});

module.exports = router;
