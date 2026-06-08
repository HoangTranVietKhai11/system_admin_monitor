const axios = require('axios');
require('dotenv').config();
const { ADService, AlertService, UserService } = require('./services');

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT_ID = process.env.TELEGRAM_CHAT_ID;
const API_URL = `https://api.telegram.org/bot${BOT_TOKEN}`;

let lastUpdateId = 0;

const TelegramBotService = {
  async pollUpdates() {
    if (!BOT_TOKEN || !CHAT_ID) return;

    try {
      const res = await axios.get(`${API_URL}/getUpdates`, {
        params: { offset: lastUpdateId + 1, timeout: 10 }
      });

      const updates = res.data.result;
      for (const update of updates) {
        lastUpdateId = update.update_id;
        if (update.message && update.message.chat.id.toString() === CHAT_ID.toString()) {
          await this.handleMessage(update.message);
        }
      }
    } catch (err) {
      console.error('[TelegramBot] Polling error:', err.message);
    }
  },

  async handleMessage(message) {
    const text = message.text?.toLowerCase();
    if (!text) return;

    console.log(`🤖 [TelegramBot] Received command: ${text}`);

    if (text === '/start') {
      await this.sendReply('Chào sếp! Tôi là <b>IT Admin Bot</b>. Sếp có thể dùng các lệnh sau:\n\n/status - Kiểm tra sức khỏe Server\n/alerts - Xem cảnh báo chưa xử lý\n/users - Thống kê người dùng chung\n/list_users - Liệt kê 10 user mới nhất\n/backup - Sao lưu cơ sở dữ liệu');
    } 
    else if (text === '/status') {
      await this.sendReply('⏳ Đang lấy dữ liệu sức khỏe server...');
      const health = await ADService.getSystemHealth();
      if (health.success) {
        const h = health.data;
        const msg = `
📊 <b>SERVER HEALTH REPORT</b>
-------------------------
🖥 <b>CPU:</b> ${h.cpuUsage}%
💾 <b>RAM:</b> ${h.ramUsage}%
💽 <b>Disk:</b> ${h.diskUsage}%
⏱ <b>Uptime:</b> ${h.uptime}
⏰ <b>Time:</b> ${h.timestamp}
        `.trim();
        await this.sendReply(msg);
      } else {
        await this.sendReply('❌ Không thể lấy dữ liệu từ Micro-Agent.');
      }
    }
    else if (text === '/alerts') {
      const alerts = AlertService.getUnresolved();
      if (alerts.length === 0) {
        await this.sendReply('✅ Hiện tại không có cảnh báo nào chưa xử lý. Hệ thống an toàn!');
      } else {
        let msg = `🚨 <b>CÓ ${alerts.length} CẢNH BÁO CHƯA XỬ LÝ:</b>\n\n`;
        alerts.slice(0, 5).forEach((a, i) => {
          msg += `${i+1}. [${a.severity.toUpperCase()}] ${a.alert_type}\n   - ${a.details}\n\n`;
        });
        if (alerts.length > 5) msg += `...và ${alerts.length - 5} cảnh báo khác.`;
        await this.sendReply(msg);
      }
    }
    else if (text === '/users') {
      const stats = UserService.getStats();
      const msg = `
👥 <b>USER STATISTICS</b>
-------------------------
👤 <b>Tổng cộng:</b> ${stats.total}
✅ <b>Hoạt động:</b> ${stats.active}
🔒 <b>Bị khóa:</b> ${stats.locked}
      `.trim();
      await this.sendReply(msg);
    }
    else if (text === '/list_users') {
      const result = await UserService.getAll({ limit: 10 });
      const users = result.users || [];
      if (users.length === 0) {
        await this.sendReply('Không có người dùng nào.');
      } else {
        let msg = `👥 <b>DANH SÁCH USER (10 người mới nhất):</b>\n\n`;
        users.forEach((u, i) => {
          const status = u.is_locked ? '❌ Khóa' : '✅ OK';
          msg += `${i+1}. <code>${u.username}</code> - ${status} (${u.display_name})\n`;
        });
        await this.sendReply(msg);
      }
    }
    else if (text === '/backup') {
      await this.sendReply('💾 Đang tiến hành sao lưu cơ sở dữ liệu...');
      try {
        const fs = require('fs');
        const path = require('path');
        const rootDir = process.cwd();
        const dbPath = path.join(rootDir, 'data/itmonitor.db');
        const backupDir = path.join(rootDir, 'backups');
        
        if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir);
        
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const backupPath = path.join(backupDir, `backup-${timestamp}.sqlite`);
        
        if (!fs.existsSync(dbPath)) {
          throw new Error(`Không tìm thấy file DB tại: ${dbPath}`);
        }

        fs.copyFileSync(dbPath, backupPath);
        await this.sendReply(`✅ Sao lưu thành công!\n📄 File: <code>${path.basename(backupPath)}</code>\n📍 Thư mục: <code>/backups</code>`);
      } catch (err) {
        await this.sendReply(`❌ Lỗi sao lưu: ${err.message}`);
      }
    }
    else {
      await this.sendReply('🤔 Lệnh này tôi chưa được học. Sếp gõ /start để xem các lệnh hỗ trợ nhé.');
    }
  },

  async sendReply(text) {
    try {
      await axios.post(`${API_URL}/sendMessage`, {
        chat_id: CHAT_ID,
        text,
        parse_mode: 'HTML'
      });
    } catch (err) {
      console.error('[TelegramBot] Reply error:', err.message);
    }
  },

  async start() {
    console.log('🤖 Telegram Bot Service started (Listening for commands...)');
    
    const run = async () => {
      await this.pollUpdates();
      // Wait 1s after completion before next poll to avoid overlap
      setTimeout(run, 1000);
    };
    
    run();
  }
};

module.exports = TelegramBotService;
