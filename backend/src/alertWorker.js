const cron = require('node-cron');
const { AlertService } = require('./services/services');

let isRunning = false;

/**
 * Start background alert detection worker
 * Runs every 30 seconds
 */
function startAlertWorker() {
  console.log('🔍 Alert detection worker started (every 10s)');

  cron.schedule('*/10 * * * * *', async () => {
    if (isRunning) return; // Prevent overlapping runs
    isRunning = true;
    try {
      await AlertService.runDetection();
    } catch (err) {
      console.error('[AlertWorker] Detection error:', err.message);
    } finally {
      isRunning = false;
    }
  });
}

module.exports = { startAlertWorker };
