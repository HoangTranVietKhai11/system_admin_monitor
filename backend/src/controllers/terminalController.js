const express = require('express');
const { TerminalService } = require('../services/services');
const { requireAuth, apiSuccess, apiError } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

/**
 * POST /api/terminal/exec — Execute remote command
 */
router.post('/exec', async (req, res) => {
  try {
    const { command } = req.body;
    if (!command) return apiError(res, 'Command is required', 400);

    const result = await TerminalService.execute(command);
    
    // Log the action for audit
    const { AdminActionRepository } = require('../repositories/repositories');
    await AdminActionRepository.log({
      actionType: 'REMOTE_EXEC',
      adminUsername: req.user.username,
      details: `Executed: ${command.substring(0, 100)}${command.length > 100 ? '...' : ''}`,
      isSuccess: result.success
    });

    return apiSuccess(res, result);
  } catch (err) {
    console.error('[Terminal] error:', err);
    return apiError(res, 'Failed to execute command', 500, err.message);
  }
});

module.exports = router;
