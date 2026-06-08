const { query } = require('../database/db');

// ── User Repository ────────────────────────────────────────────────────
const UserRepository = {
  async findAll(filters = {}) {
    let sql = 'SELECT * FROM ad_users WHERE 1=1';
    const params = [];
    let paramIdx = 1;

    if (filters.search) {
      sql += ` AND (username ILIKE $${paramIdx} OR display_name ILIKE $${paramIdx + 1} OR email ILIKE $${paramIdx + 2} OR department ILIKE $${paramIdx + 3})`;
      const s = `%${filters.search}%`;
      params.push(s, s, s, s);
      paramIdx += 4;
    }
    if (filters.is_locked !== undefined) {
      sql += ` AND is_locked = $${paramIdx}`;
      params.push(filters.is_locked ? 1 : 0);
      paramIdx++;
    }
    if (filters.department) {
      sql += ` AND department = $${paramIdx}`;
      params.push(filters.department);
      paramIdx++;
    }
    if (filters.group) {
      sql += ` AND groups ILIKE $${paramIdx}`;
      params.push(`%${filters.group}%`);
      paramIdx++;
    }
    if (filters.is_enabled !== undefined) {
      sql += ` AND is_enabled = $${paramIdx}`;
      params.push(filters.is_enabled ? 1 : 0);
      paramIdx++;
    }

    sql += ' ORDER BY display_name ASC';
    const res = await query(sql, params);
    return res.rows;
  },

  async findByUsername(username) {
    const res = await query('SELECT * FROM ad_users WHERE username = $1', [username]);
    return res.rows[0];
  },

  async create(data) {
    const sql = `
      INSERT INTO ad_users (username, display_name, email, department, title, groups, is_locked, is_enabled, bad_pwd_count)
      VALUES ($1, $2, $3, $4, $5, $6, 0, 1, 0)
      RETURNING id
    `;
    const res = await query(sql, [data.username, data.displayName, data.email, data.department, data.title || '', data.groups || '']);
    return { id: res.rows[0].id, ...data };
  },

  async update(username, data) {
    const sql = `
      UPDATE ad_users 
      SET display_name = $1, email = $2, department = $3, title = $4, groups = $5, updated_at = NOW()
      WHERE username = $6
    `;
    return await query(sql, [data.displayName, data.email, data.department, data.title || '', data.groups || '', username]);
  },

  async unlock(username) {
    return await query(`
      UPDATE ad_users SET is_locked = 0, bad_pwd_count = 0, updated_at = NOW() WHERE username = $1
    `, [username]);
  },

  async updateLockStatus(username, isLocked, badPwdCount) {
    return await query(`
      UPDATE ad_users SET is_locked = $1, bad_pwd_count = $2, updated_at = NOW() WHERE username = $3
    `, [isLocked ? 1 : 0, badPwdCount, username]);
  },

  async delete(username) {
    return await query('DELETE FROM ad_users WHERE username = $1', [username]);
  },

  async getDepartments() {
    try {
      const res = await query('SELECT DISTINCT department FROM ad_users WHERE department IS NOT NULL ORDER BY department ASC');
      return res.rows.map(r => r.department).filter(d => d && d.trim() !== '');
    } catch (err) {
      console.error('[UserRepository] getDepartments error:', err);
      return [];
    }
  },

  async getGroups() {
    try {
      const res = await query('SELECT DISTINCT groups FROM ad_users WHERE groups IS NOT NULL');
      const groupSet = new Set();
      res.rows.forEach(r => {
        if (r.groups) {
          r.groups.split(',').forEach(g => {
            const trimmed = g.trim();
            if (trimmed) groupSet.add(trimmed);
          });
        }
      });
      return Array.from(groupSet).sort();
    } catch (err) {
      console.error('[UserRepository] getGroups error:', err);
      return [];
    }
  },

  async getStats() {
    const total = await query('SELECT COUNT(*) as c FROM ad_users');
    const active = await query('SELECT COUNT(*) as c FROM ad_users WHERE is_enabled = 1 AND is_locked = 0');
    const locked = await query('SELECT COUNT(*) as c FROM ad_users WHERE is_locked = 1');
    const disabled = await query('SELECT COUNT(*) as c FROM ad_users WHERE is_enabled = 0');
    
    return {
      total: parseInt(total.rows[0].c),
      active: parseInt(active.rows[0].c),
      locked: parseInt(locked.rows[0].c),
      disabled: parseInt(disabled.rows[0].c),
    };
  },
};

// ── Security Event Repository ──────────────────────────────────────────
const EventRepository = {
  async findAll(filters = {}) {
    let sql = 'SELECT * FROM security_events WHERE 1=1';
    const params = [];
    let paramIdx = 1;

    if (filters.event_id) {
      sql += ` AND event_id = $${paramIdx}`;
      params.push(filters.event_id);
      paramIdx++;
    }
    if (filters.username) {
      sql += ` AND username ILIKE $${paramIdx}`;
      params.push(`%${filters.username}%`);
      paramIdx++;
    }
    if (filters.source_ip) {
      sql += ` AND source_ip ILIKE $${paramIdx}`;
      params.push(`%${filters.source_ip}%`);
      paramIdx++;
    }
    if (filters.date_from) {
      sql += ` AND timestamp >= $${paramIdx}`;
      params.push(filters.date_from);
      paramIdx++;
    }
    if (filters.date_to) {
      sql += ` AND timestamp <= $${paramIdx}`;
      params.push(filters.date_to);
      paramIdx++;
    }
    if (filters.is_success !== undefined) {
      sql += ` AND is_success = $${paramIdx}`;
      params.push(filters.is_success ? 1 : 0);
      paramIdx++;
    }

    const page = parseInt(filters.page) || 1;
    const limit = parseInt(filters.limit) || 50;
    const offset = (page - 1) * limit;

    const countSql = sql.replace('SELECT *', 'SELECT COUNT(*) as c');
    const countRes = await query(countSql, params);
    const total = parseInt(countRes.rows[0]?.c || 0);

    sql += ` ORDER BY timestamp DESC LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`;
    params.push(limit, offset);

    const res = await query(sql, params);
    return { events: res.rows, total, page, limit };
  },

  async getHourlyStats(hours = 24) {
    // PostgreSQL equivalent of strftime
    return (await query(`
      SELECT
        TO_CHAR(timestamp, 'YYYY-MM-DD HH24:00') as hour,
        COUNT(*) as total,
        SUM(CASE WHEN event_id = 4625 THEN 1 ELSE 0 END) as failed_logins,
        SUM(CASE WHEN event_id = 4740 THEN 1 ELSE 0 END) as lockouts,
        SUM(CASE WHEN is_success = 1 THEN 1 ELSE 0 END) as success
      FROM security_events
      WHERE timestamp >= NOW() - INTERVAL '${hours} hours'
      GROUP BY hour
      ORDER BY hour ASC
    `)).rows;
  },

  async getDailyStats(days = 7) {
    return (await query(`
      SELECT
        TO_CHAR(timestamp, 'YYYY-MM-DD') as date,
        COUNT(*) as total,
        SUM(CASE WHEN event_id = 4625 THEN 1 ELSE 0 END) as failed_logins,
        SUM(CASE WHEN event_id = 4740 THEN 1 ELSE 0 END) as lockouts,
        SUM(CASE WHEN is_success = 1 THEN 1 ELSE 0 END) as success
      FROM security_events
      WHERE timestamp >= NOW() - INTERVAL '${days} days'
      GROUP BY date
      ORDER BY date ASC
    `)).rows;
  },

  async getTopAttackers(limit = 10) {
    return (await query(`
      SELECT source_ip, COUNT(*) as fail_count, MAX(timestamp) as last_attempt
      FROM security_events
      WHERE event_id = 4625 AND timestamp >= NOW() - INTERVAL '24 hours'
      GROUP BY source_ip
      ORDER BY fail_count DESC
      LIMIT $1
    `, [limit])).rows;
  },

  async getRecentEvents(limit = 10) {
    return (await query(`
      SELECT * FROM security_events
      WHERE event_id IN (4625, 4740)
      ORDER BY timestamp DESC
      LIMIT $1
    `, [limit])).rows;
  },

  async insert(event) {
    const sql = `
      INSERT INTO security_events (event_id, username, source_ip, workstation_name, timestamp, message, is_success)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (event_id, username, timestamp) DO NOTHING
    `;
    return await query(sql, [event.eventId, event.username, event.sourceIp, event.workstationName, event.timestamp, event.message, event.isSuccess ? 1 : 0]);
  },

  async getFailCountInWindow(username, sourceIp, windowMinutes = 5) {
    if (username) {
      const res = await query(`
        SELECT COUNT(*) as c FROM security_events
        WHERE event_id = 4625 AND username = $1
        AND timestamp >= NOW() - INTERVAL '${windowMinutes} minutes'
      `, [username]);
      return parseInt(res.rows[0].c);
    }
    const res = await query(`
      SELECT COUNT(*) as c FROM security_events
      WHERE event_id = 4625 AND source_ip = $1
      AND timestamp >= NOW() - INTERVAL '${windowMinutes} minutes'
    `, [sourceIp]);
    return parseInt(res.rows[0].c);
  },
};

// ── Alert Repository ───────────────────────────────────────────────────
const AlertRepository = {
  async findAll(filters = {}) {
    let sql = 'SELECT * FROM security_alerts WHERE 1=1';
    const params = [];
    let paramIdx = 1;

    if (filters.is_resolved !== undefined) {
      sql += ` AND is_resolved = $${paramIdx}`;
      params.push(filters.is_resolved ? 1 : 0);
      paramIdx++;
    }
    if (filters.severity) {
      sql += ` AND severity = $${paramIdx}`;
      params.push(filters.severity);
      paramIdx++;
    }

    sql += ' ORDER BY detected_at DESC';
    const res = await query(sql, params);
    return res.rows;
  },

  async findById(id) {
    const res = await query('SELECT * FROM security_alerts WHERE id = $1', [id]);
    return res.rows[0];
  },

  async create(alert) {
    const sql = `
      INSERT INTO security_alerts (alert_type, username, source_ip, fail_count, severity, details)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id
    `;
    const res = await query(sql, [alert.alertType, alert.username, alert.sourceIp, alert.failCount, alert.severity, alert.details]);
    return res.rows[0].id;
  },

  async resolve(id) {
    return await query(`
      UPDATE security_alerts SET is_resolved = 1, resolved_at = NOW() WHERE id = $1
    `, [id]);
  },

  async getUnresolved() {
    const res = await query('SELECT * FROM security_alerts WHERE is_resolved = 0 ORDER BY detected_at DESC');
    return res.rows;
  },

  async hasRecentAlert(alertType, identifier, windowMinutes = 60) {
    const res = await query(`
      SELECT id FROM security_alerts
      WHERE alert_type = $1 AND (username = $2 OR source_ip = $3)
      AND detected_at >= NOW() - INTERVAL '${windowMinutes} minutes'
      AND is_resolved = 0
      LIMIT 1
    `, [alertType, identifier, identifier]);
    return res.rows[0];
  },
};

// ── Admin Action Repository ────────────────────────────────────────────
const AdminActionRepository = {
  async log(data) {
    const sql = `
      INSERT INTO admin_actions (action_type, target_username, admin_username, details, is_success, error_message)
      VALUES ($1, $2, $3, $4, $5, $6)
    `;
    return await query(sql, [
      data.actionType,
      data.targetUsername || null,
      data.adminUsername,
      data.details || null,
      data.isSuccess !== false ? 1 : 0,
      data.errorMessage || null
    ]);
  },

  async findAll(limit = 100) {
    const res = await query('SELECT * FROM admin_actions ORDER BY timestamp DESC LIMIT $1', [limit]);
    return res.rows;
  },
};

// ── Admin Account Repository ───────────────────────────────────────────
const AdminAccountRepository = {
  async findByUsername(username) {
    const res = await query('SELECT * FROM admin_accounts WHERE username = $1', [username]);
    return res.rows[0];
  },

  async updateLastLogin(username) {
    return await query("UPDATE admin_accounts SET last_login = NOW() WHERE username = $1", [username]);
  },
};

module.exports = {
  UserRepository,
  EventRepository,
  AlertRepository,
  AdminActionRepository,
  AdminAccountRepository,
};
