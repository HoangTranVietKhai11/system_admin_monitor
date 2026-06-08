const axios = require('axios');
require('dotenv').config();

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

const NotificationService = {
  async sendTelegram(message) {
    if (!BOT_TOKEN || !CHAT_ID) {
      // Silently skip if not configured
      return;
    }

    try {
      const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
      await axios.post(url, {
        chat_id: CHAT_ID,
        text: message,
        parse_mode: 'HTML'
      });
      console.log('✅ Telegram notification sent');
    } catch (err) {
      console.error('❌ Failed to send Telegram notification:', err.message);
    }
  },

  async notifyAlert(alert) {
    const icon = alert.severity === 'critical' ? '🚨' : alert.severity === 'high' ? '⚠️' : '🔔';
    const message = `
${icon} <b>AD SECURITY ALERT</b>
-------------------------
<b>Type:</b> ${alert.alert_type}
<b>Severity:</b> ${alert.severity.toUpperCase()}
<b>Details:</b> ${alert.details}
<b>Target:</b> ${alert.username || alert.source_ip || 'N/A'}
<b>Time:</b> ${new Date().toLocaleString()}
-------------------------
<a href="http://localhost:3000/alerts">View in Dashboard</a>
    `.trim();

    await this.sendTelegram(message);
  }
};

module.exports = NotificationService;
