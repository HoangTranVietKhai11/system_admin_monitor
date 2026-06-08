const express = require('express');
const { SecurityService } = require('../services/services');
const { requireAuth, apiSuccess, apiError } = require('../middleware/auth');
const { stringify } = require('csv-stringify/sync');

const router = express.Router();
router.use(requireAuth);

/**
 * GET /api/logs — Security events with filters + pagination
 */
router.get('/', async (req, res) => {
  try {
    const filters = {
      event_id: req.query.event_id ? parseInt(req.query.event_id) : undefined,
      username: req.query.username,
      source_ip: req.query.source_ip,
      date_from: req.query.date_from,
      date_to: req.query.date_to,
      is_success: req.query.is_success !== undefined ? req.query.is_success === 'true' : undefined,
      page: req.query.page || 1,
      limit: req.query.limit || 50,
    };
    const result = await SecurityService.getLogs(filters);
    return apiSuccess(res, result);
  } catch (err) {
    console.error('[Logs] error:', err);
    return apiError(res, 'Failed to fetch logs', 500, err.message);
  }
});

/**
 * GET /api/logs/stats/hourly — For chart (last N hours)
 */
router.get('/stats/hourly', async (req, res) => {
  try {
    const hours = parseInt(req.query.hours) || 24;
    const stats = await SecurityService.getHourlyStats(hours);
    return apiSuccess(res, stats);
  } catch (err) {
    return apiError(res, 'Failed to fetch hourly stats', 500, err.message);
  }
});

/**
 * GET /api/logs/stats/daily — For chart (last N days)
 */
router.get('/stats/daily', async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 7;
    const stats = await SecurityService.getDailyStats(days);
    return apiSuccess(res, stats);
  } catch (err) {
    return apiError(res, 'Failed to fetch daily stats', 500, err.message);
  }
});

/**
 * GET /api/logs/stats/attackers — Top attacker IPs
 */
router.get('/stats/attackers', async (req, res) => {
  try {
    const attackers = await SecurityService.getTopAttackers();
    return apiSuccess(res, attackers);
  } catch (err) {
    return apiError(res, 'Failed to fetch attacker stats', 500, err.message);
  }
});

/**
 * GET /api/logs/recent — Recent events for dashboard widget
 */
router.get('/recent', async (req, res) => {
  try {
    const events = await SecurityService.getRecentEvents();
    return apiSuccess(res, events);
  } catch (err) {
    return apiError(res, 'Failed to fetch recent events', 500, err.message);
  }
});

/**
 * GET /api/logs/export — Export CSV
 */
router.get('/export', async (req, res) => {
  try {
    const filters = {
      event_id: req.query.event_id ? parseInt(req.query.event_id) : undefined,
      username: req.query.username,
      date_from: req.query.date_from,
      date_to: req.query.date_to,
    };
    const events = await SecurityService.getAllForExport(filters);
    const csvData = stringify(events, {
      header: true,
      columns: ['id', 'event_id', 'username', 'source_ip', 'workstation_name', 'timestamp', 'message', 'is_success'],
    });
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="security_logs_${Date.now()}.csv"`);
    return res.send(csvData);
  } catch (err) {
    return apiError(res, 'Export failed', 500, err.message);
  }
});

module.exports = router;
