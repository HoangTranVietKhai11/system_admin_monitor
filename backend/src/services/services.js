const { UserRepository, EventRepository, AlertRepository, AdminActionRepository } = require('../repositories/repositories');
const psService = require('./powershellService');
const NotificationService = require('./notificationService');
const { query } = require('../database/db');

// ──────────────────────────────────────────────────────────────────────
// USER SERVICE
// ──────────────────────────────────────────────────────────────────────
const UserService = {
  async getAll(filters) {
    // Try real AD first
    const adResult = await psService.getADUsers();
    if (adResult.fromAD && adResult.users.length > 0) {
      // Sync AD users to DB
      for (const u of adResult.users) {
        const existing = await UserRepository.findByUsername(u.SamAccountName);
        if (!existing) {
          await UserRepository.create({
            username: u.SamAccountName,
            displayName: u.DisplayName || u.SamAccountName,
            email: u.EmailAddress || '',
            department: u.Department || '',
            title: u.Title || '',
          });
        }
      }
    }
    return await UserRepository.findAll(filters);
  },

  async getById(username) {
    return await UserRepository.findByUsername(username);
  },

  async create(data, adminUsername) {
    // Try real AD
    const psResult = await psService.createADUser(data);

    // Always create in local DB for tracking
    const user = await UserRepository.create(data);

    await AdminActionRepository.log({
      actionType: 'CREATE_USER',
      targetUsername: data.username,
      adminUsername,
      details: `Created user ${data.username} (${data.displayName}) in dept ${data.department}`,
      isSuccess: true,
    });

    return { user, adSuccess: psResult.success };
  },

  async unlock(username, adminUsername) {
    // Try real AD
    const psResult = await psService.unlockAccount(username);

    // Update local DB
    await UserRepository.unlock(username);

    await AdminActionRepository.log({
      actionType: 'UNLOCK_ACCOUNT',
      targetUsername: username,
      adminUsername,
      details: `Unlocked account for user ${username}. AD: ${psResult.success ? 'success' : 'local only'}`,
      isSuccess: true,
    });

    return { success: true, adSuccess: psResult.success };
  },

  async resetPassword(username, newPassword, adminUsername) {
    const psResult = await psService.resetPassword(username, newPassword);

    await AdminActionRepository.log({
      actionType: 'RESET_PASSWORD',
      targetUsername: username,
      adminUsername,
      details: `Password reset for user ${username}. AD: ${psResult.success ? 'success' : 'local only'}`,
      isSuccess: true,
    });

    return { success: true, adSuccess: psResult.success };
  },

  async delete(username, adminUsername) {
    await UserRepository.delete(username);

    await AdminActionRepository.log({
      actionType: 'DELETE_USER',
      targetUsername: username,
      adminUsername,
      details: `Deleted user ${username} from system`,
      isSuccess: true,
    });

    return { success: true };
  },

  async update(username, data, adminUsername) {
    await UserRepository.update(username, data);

    await AdminActionRepository.log({
      actionType: 'UPDATE_USER',
      targetUsername: username,
      adminUsername,
      details: `Updated user info for ${username}: ${JSON.stringify(data)}`,
      isSuccess: true,
    });

    return { success: true };
  },

  getStats: async () => await UserRepository.getStats(),
  getDepartments: async () => await UserRepository.getDepartments(),
  getGroups: async () => await UserRepository.getGroups(),
};

// ──────────────────────────────────────────────────────────────────────
// SECURITY EVENT SERVICE
// ──────────────────────────────────────────────────────────────────────
const SecurityService = {
  async getLogs(filters) {
    // Try to pull fresh events from Windows Event Log
    const { fromPS, events } = await psService.getSecurityEvents(12);
    if (fromPS && events.length > 0) {
      for (const e of events) {
        try {
          // Handle PowerShell JSON date format /Date(123456789)/
          let timestamp = e.TimeCreated;
          if (typeof timestamp === 'string' && timestamp.includes('/Date(')) {
            const ms = parseInt(timestamp.match(/\/Date\((\d+)\)\//)[1]);
            timestamp = new Date(ms).toISOString();
          } else {
            timestamp = new Date(e.TimeCreated).toISOString();
          }

          await EventRepository.insert({
            eventId: e.Id,
            username: extractUsername(e.Message),
            sourceIp: extractIp(e.Message),
            workstationName: '',
            timestamp,
            message: e.Message?.substring(0, 500) || '',
            isSuccess: e.Id === 4624,
          });
        } catch (err) {
          // Skip malformed events
        }
      }
    }
    return await EventRepository.findAll(filters);
  },

  getHourlyStats: async (hours) => await EventRepository.getHourlyStats(hours),
  getDailyStats: async (days) => await EventRepository.getDailyStats(days),
  getTopAttackers: async () => await EventRepository.getTopAttackers(),
  async getRecentEvents(limit = 10) {
    let events = await EventRepository.getRecentEvents(limit);
    if (events.length === 0) {
      await this.getLogs({ limit: 100 });
      events = await EventRepository.getRecentEvents(limit);
    }
    return events;
  },

  async getAllForExport(filters) {
    const result = await EventRepository.findAll({ ...filters, limit: 10000, page: 1 });
    return result.events;
  },
};

// ──────────────────────────────────────────────────────────────────────
// ALERT SERVICE
// ──────────────────────────────────────────────────────────────────────
const AlertService = {
  getAll: async (filters) => await AlertRepository.findAll(filters),
  getUnresolved: async () => await AlertRepository.getUnresolved(),

  async resolve(id, adminUsername) {
    await AlertRepository.resolve(id);
    await AdminActionRepository.log({
      actionType: 'RESOLVE_ALERT',
      adminUsername,
      details: `Resolved security alert #${id}`,
      isSuccess: true,
    });
    return { success: true };
  },

  // Core detection logic
  async runDetection() {
    // 1. Fetch fresh logs from Micro-Agent first
    try {
      await SecurityService.getLogs({ limit: 100 });
    } catch (err) {
      console.error('[AlertService] Failed to fetch logs for detection:', err.message);
    }

    // Rule 1: Brute force - same username, ≥5 fails in 5 min
    const bruteRes = await query(`
      SELECT username, COUNT(*) as cnt
      FROM security_events
      WHERE event_id = 4625 AND timestamp >= NOW() - INTERVAL '5 minutes'
      GROUP BY username
      HAVING COUNT(*) >= 5
    `);

    for (const t of bruteRes.rows) {
      const cnt = parseInt(t.cnt);
      if (!(await AlertRepository.hasRecentAlert('BRUTE_FORCE', t.username, 60))) {
        const alertId = await AlertRepository.create({
          alertType: 'BRUTE_FORCE',
          username: t.username,
          sourceIp: null,
          failCount: cnt,
          severity: cnt >= 10 ? 'critical' : 'high',
          details: `Brute force detected: ${cnt} failed logins for user "${t.username}" in last 5 minutes`,
        });
        console.log(`🚨 [Alert] Brute force detected for ${t.username}`);
        NotificationService.notifyAlert({ id: alertId, alertType: 'BRUTE_FORCE', username: t.username, severity: cnt >= 10 ? 'critical' : 'high', details: `Brute force detected: ${cnt} failed logins for user "${t.username}" in last 5 minutes` });
      }
    }

    // Rule 2: Password spray - same IP, ≥5 different users in 5 min
    const sprayRes = await query(`
      SELECT source_ip, COUNT(DISTINCT username) as user_cnt, COUNT(*) as total_cnt
      FROM security_events
      WHERE event_id = 4625 AND timestamp >= NOW() - INTERVAL '5 minutes'
      GROUP BY source_ip
      HAVING COUNT(DISTINCT username) >= 5
    `);

    for (const t of sprayRes.rows) {
      const user_cnt = parseInt(t.user_cnt);
      const total_cnt = parseInt(t.total_cnt);
      if (!(await AlertRepository.hasRecentAlert('PASSWORD_SPRAY', t.source_ip, 60))) {
        const alertId = await AlertRepository.create({
          alertType: 'PASSWORD_SPRAY',
          username: null,
          sourceIp: t.source_ip,
          failCount: total_cnt,
          severity: 'critical',
          details: `Password spray attack from ${t.source_ip}: targeted ${user_cnt} accounts with ${total_cnt} attempts`,
        });
        console.log(`🚨 [Alert] Password spray from ${t.source_ip}`);
        NotificationService.notifyAlert({ id: alertId, alertType: 'PASSWORD_SPRAY', sourceIp: t.source_ip, severity: 'critical', details: `Password spray attack from ${t.source_ip}: targeted ${user_cnt} accounts with ${total_cnt} attempts` });
      }
    }

    // Rule 3: Account lockout events
    const lockoutRes = await query(`
      SELECT username, COUNT(*) as cnt
      FROM security_events
      WHERE event_id = 4740 AND timestamp >= NOW() - INTERVAL '5 minutes'
      GROUP BY username
    `);

    for (const t of lockoutRes.rows) {
      const cnt = parseInt(t.cnt);
      if (!(await AlertRepository.hasRecentAlert('ACCOUNT_LOCKED', t.username, 30))) {
        const alertId = await AlertRepository.create({
          alertType: 'ACCOUNT_LOCKED',
          username: t.username,
          sourceIp: null,
          failCount: cnt,
          severity: 'medium',
          details: `Account "${t.username}" was locked out`,
        });
        await UserRepository.updateLockStatus(t.username, true, 5);
        NotificationService.notifyAlert({ id: alertId, alertType: 'ACCOUNT_LOCKED', username: t.username, severity: 'medium', details: `Account "${t.username}" was locked out` });
      }
    }
  },

  async testTelegram(adminUsername) {
    const testAlert = {
      alert_type: 'TEST_NOTIFICATION',
      severity: 'medium',
      details: `This is a test notification from the IT Admin Monitor system triggered by ${adminUsername}`,
      username: adminUsername,
    };
    await NotificationService.notifyAlert(testAlert);
    return { success: true, message: 'Test notification sent to Telegram' };
  }
};

// ──────────────────────────────────────────────────────────────────────
// AD METADATA SERVICE
// ──────────────────────────────────────────────────────────────────────
const ADService = {
  async getOUs() {
    return await psService.getADOUs();
  },

  async createOU(name, path, adminUsername) {
    const result = await psService.createOU(name, path);
    if (result.success) {
      await AdminActionRepository.log({
        actionType: 'CREATE_OU',
        adminUsername,
        details: `Created OU "${name}" in path "${path}"`,
        isSuccess: true,
      });
    }
    return result;
  },

  async deleteOU(dn, adminUsername) {
    const result = await psService.deleteOU(dn);
    if (result.success) {
      await AdminActionRepository.log({
        actionType: 'DELETE_OU',
        adminUsername,
        details: `Deleted OU: ${dn}`,
        isSuccess: true,
      });
    }
    return result;
  },

  async getGroups() {
    return await psService.getADGroups();
  },

  async createGroup(name, path, category, scope, adminUsername) {
    const result = await psService.createGroup(name, path, category, scope);
    if (result.success) {
      await AdminActionRepository.log({
        actionType: 'CREATE_GROUP',
        adminUsername,
        details: `Created group "${name}" in path "${path}"`,
        isSuccess: true,
      });
    }
    return result;
  },

  async deleteGroup(dn, adminUsername) {
    const result = await psService.deleteGroup(dn);
    if (result.success) {
      await AdminActionRepository.log({
        actionType: 'DELETE_GROUP',
        adminUsername,
        details: `Deleted group: ${dn}`,
        isSuccess: true,
      });
    }
    return result;
  },

  async getGroupMembers(groupDN) {
    return await psService.getGroupMembers(groupDN);
  },

  async addGroupMember(groupDN, userDN, adminUsername) {
    const result = await psService.addGroupMember(groupDN, userDN);
    if (result.success) {
      await AdminActionRepository.log({
        actionType: 'ADD_GROUP_MEMBER',
        adminUsername,
        details: `Added user ${userDN} to group ${groupDN}`,
        isSuccess: true,
      });
    }
    return result;
  },

  async removeGroupMember(groupDN, userDN, adminUsername) {
    const result = await psService.removeGroupMember(groupDN, userDN);
    if (result.success) {
      await AdminActionRepository.log({
        actionType: 'REMOVE_GROUP_MEMBER',
        adminUsername,
        details: `Removed user ${userDN} from group ${groupDN}`,
        isSuccess: true,
      });
    }
    return result;
  },

  async getGPOs() {
    return await psService.getADGPOs();
  },

  async linkGPO(gpoName, targetDN, adminUsername) {
    const result = await psService.linkGPO(gpoName, targetDN);
    if (result.success) {
      await AdminActionRepository.log({
        actionType: 'LINK_GPO',
        adminUsername,
        details: `Linked GPO "${gpoName}" to OU: ${targetDN}`,
        isSuccess: true,
      });
    }
    return result;
  },

  async unlinkGPO(gpoName, targetDN, adminUsername) {
    const result = await psService.unlinkGPO(gpoName, targetDN);
    if (result.success) {
      await AdminActionRepository.log({
        actionType: 'UNLINK_GPO',
        adminUsername,
        details: `Unlinked GPO "${gpoName}" from OU: ${targetDN}`,
        isSuccess: true,
      });
    }
    return result;
  },

  async createGPO(name, adminUsername) {
    const result = await psService.createGPO(name);
    if (result.success) {
      await AdminActionRepository.log({
        actionType: 'CREATE_GPO',
        adminUsername,
        details: `Created new GPO: ${name}`,
        isSuccess: true,
      });
    }
    return result;
  },

  async deleteGPO(guid, adminUsername) {
    const result = await psService.deleteGPO(guid);
    if (result.success) {
      await AdminActionRepository.log({
        actionType: 'DELETE_GPO',
        adminUsername,
        details: `Deleted GPO GUID: ${guid}`,
        isSuccess: true,
      });
    }
    return result;
  },

  async getSystemHealth() {
    return await psService.executeHealthCheck();
  },
};

// ── Helpers ────────────────────────────────────────────────────────────
function extractUsername(message) {
  if (!message) return 'unknown';
  const match = message.match(/Account Name:\s+([^\s\r\n]+)/);
  return match ? match[1] : 'unknown';
}

function extractIp(message) {
  if (!message) return '';
  const match = message.match(/Source Network Address:\s+([^\s\r\n]+)/);
  return match ? match[1] : '';
}

const TerminalService = {
  async execute(command) {
    return await psService.executeTerminalCommand(command);
  }
};

const SystemService = {
  async getServices() {
    return await psService.getServices();
  },

  async controlService(name, action, adminUsername) {
    const result = await psService.controlService(name, action);
    if (result.success) {
      await AdminActionRepository.log({
        actionType: 'CONTROL_SERVICE',
        adminUsername,
        details: `${action.toUpperCase()} service: ${name}`,
        isSuccess: true,
      });
    }
    return result;
  }
};

module.exports = {
  UserService,
  SecurityService,
  ADService,
  AlertService,
  AdminActionRepository,
  TerminalService,
  SystemService
};
