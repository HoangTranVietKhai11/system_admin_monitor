const { query, getDb, createSchema } = require('../database/db');
const bcrypt = require('bcryptjs');
const { faker } = require('@faker-js/faker');

const DEPARTMENTS = ['IT', 'Finance', 'HR', 'Marketing', 'Engineering', 'Sales', 'Legal', 'Operations'];
const TITLES = ['Manager', 'Engineer', 'Analyst', 'Specialist', 'Director', 'Developer', 'Administrator', 'Coordinator'];

function randomDate(start, end) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime())).toISOString();
}

function randomIp() {
  return `192.168.${Math.floor(Math.random() * 5) + 1}.${Math.floor(Math.random() * 254) + 1}`;
}

async function seed() {
  console.log('🌱 Seeding Supabase database...');
  
  try {
    // Ensure tables exist
    await createSchema();
    // ── Admin Account ──────────────────────────────────────────────
    const adminExists = (await query('SELECT id FROM admin_accounts WHERE username = $1', ['admin'])).rows[0];
    if (!adminExists) {
      const hash = await bcrypt.hash('Admin@123', 12);
      await query(`
        INSERT INTO admin_accounts (username, password_hash, display_name, role)
        VALUES ($1, $2, $3, $4)
      `, ['admin', hash, 'System Administrator', 'superadmin']);
      console.log('✅ Admin account created: admin / Admin@123');
    }

    // ── AD Users ───────────────────────────────────────────────────
    const userCount = parseInt((await query('SELECT COUNT(*) as c FROM ad_users')).rows[0].c);
    if (userCount === 0) {
      const names = [
        ['john.smith', 'John Smith'], ['jane.doe', 'Jane Doe'], ['robert.johnson', 'Robert Johnson'],
        ['emily.davis', 'Emily Davis'], ['michael.wilson', 'Michael Wilson'], ['sarah.martinez', 'Sarah Martinez'],
        ['david.anderson', 'David Anderson'], ['lisa.taylor', 'Lisa Taylor'], ['james.thomas', 'James Thomas'],
        ['jennifer.jackson', 'Jennifer Jackson'], ['charles.white', 'Charles White'], ['patricia.harris', 'Patricia Harris'],
        ['daniel.martin', 'Daniel Martin'], ['nancy.garcia', 'Nancy Garcia'], ['matthew.rodriguez', 'Matthew Rodriguez'],
        ['betty.lewis', 'Betty Lewis'], ['christopher.lee', 'Christopher Lee'], ['margaret.walker', 'Margaret Walker'],
        ['anthony.hall', 'Anthony Hall'], ['helen.allen', 'Helen Allen'], ['mark.young', 'Mark Young'],
        ['sandra.hernandez', 'Sandra Hernandez'], ['donald.king', 'Donald King'], ['donna.wright', 'Donna Wright'],
        ['steven.lopez', 'Steven Lopez']
      ];

      for (const u of names) {
        const dept = DEPARTMENTS[Math.floor(Math.random() * DEPARTMENTS.length)];
        const title = TITLES[Math.floor(Math.random() * TITLES.length)];
        const isLocked = Math.random() < 0.1 ? 1 : 0; // 10% locked
        const isEnabled = Math.random() < 0.95 ? 1 : 0;
        const badPwd = isLocked ? Math.floor(Math.random() * 5) + 5 : Math.floor(Math.random() * 3);
        const lastLogon = randomDate(new Date('2026-04-01'), new Date());
        
        await query(`
          INSERT INTO ad_users (username, display_name, email, department, title, is_locked, is_enabled, last_logon, bad_pwd_count)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        `, [u[0], u[1], `${u[0]}@company.local`, dept, title, isLocked, isEnabled, lastLogon, badPwd]);
      }
      console.log(`✅ Seeded ${names.length} AD users`);
    }

    // ── Security Events ────────────────────────────────────────────
    const evtCount = parseInt((await query('SELECT COUNT(*) as c FROM security_events')).rows[0].c);
    if (evtCount === 0) {
      const usersRes = await query('SELECT username FROM ad_users');
      const usernames = usersRes.rows.map(u => u.username);

      const now = new Date();
      
      console.log('⏳ Generating security events (this may take a few seconds)...');

      // Helper to batch insert events if needed, but for simplicity we'll do them in a loop or use a multi-row INSERT
      // For Supabase, doing a few hundred inserts is fine.
      
      const insertEvent = async (e) => {
        await query(`
          INSERT INTO security_events (event_id, username, source_ip, workstation_name, timestamp, message, is_success)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
        `, e);
      };

      // Generate 200 normal failed logins over 7 days (reduced from 600 for speed)
      for (let i = 0; i < 200; i++) {
        const user = usernames[Math.floor(Math.random() * usernames.length)];
        const ip = randomIp();
        const ts = randomDate(new Date(now - 7 * 24 * 3600 * 1000), now);
        await insertEvent([4625, user, ip, `WS-${Math.floor(Math.random() * 50) + 1}`, ts, `An account failed to log on. Account: ${user}. Source: ${ip}`, 0]);
      }

      // Generate 20 account lock events
      for (let i = 0; i < 20; i++) {
        const user = usernames[Math.floor(Math.random() * usernames.length)];
        const ip = randomIp();
        const ts = randomDate(new Date(now - 7 * 24 * 3600 * 1000), now);
        await insertEvent([4740, user, ip, `WS-${Math.floor(Math.random() * 50) + 1}`, ts, `A user account was locked out. Account: ${user}`, 0]);
      }

      // BRUTE FORCE SIMULATION
      const attackIp = '10.0.0.99';
      const attackUser = usernames[0];
      for (let i = 0; i < 15; i++) {
        const ts = new Date(now - (2 * 3600 - i * 60) * 1000).toISOString();
        await insertEvent([4625, attackUser, attackIp, 'EXTERNAL', ts, `Brute force attempt. Account: ${attackUser}. Source: ${attackIp}`, 0]);
      }

      // PASSWORD SPRAY
      const sprayIp = '172.16.0.55';
      for (let i = 0; i < 12; i++) {
        const user = usernames[i % usernames.length];
        const ts = new Date(now - (3600 - i * 30) * 1000).toISOString();
        await insertEvent([4625, user, sprayIp, 'EXTERNAL', ts, `Password spray attempt. Account: ${user}. Source: ${sprayIp}`, 0]);
      }

      // Successful logins
      for (let i = 0; i < 50; i++) {
        const user = usernames[Math.floor(Math.random() * usernames.length)];
        const ip = randomIp();
        const ts = randomDate(new Date(now - 7 * 24 * 3600 * 1000), now);
        await insertEvent([4624, user, ip, `WS-${Math.floor(Math.random() * 50) + 1}`, ts, `An account was successfully logged on. Account: ${user}`, 1]);
      }

      console.log(`✅ Seeded security events`);
    }

    // ── Pre-seed Alerts ────────────────────────────────────────────
    const alertCount = parseInt((await query('SELECT COUNT(*) as c FROM security_alerts')).rows[0].c);
    if (alertCount === 0) {
      const firstUserRes = await query('SELECT username FROM ad_users LIMIT 1');
      const firstUsername = firstUserRes.rows[0]?.username || 'john.smith';

      await query(`
        INSERT INTO security_alerts (alert_type, username, source_ip, fail_count, severity, details)
        VALUES ($1, $2, $3, $4, $5, $6)
      `, ['BRUTE_FORCE', firstUsername, '10.0.0.99', 15, 'high', `15 failed login attempts detected in 2 hours from IP 10.0.0.99`]);

      await query(`
        INSERT INTO security_alerts (alert_type, username, source_ip, fail_count, severity, details)
        VALUES ($1, $2, $3, $4, $5, $6)
      `, ['PASSWORD_SPRAY', null, '172.16.0.55', 12, 'critical', `Password spray attack: 12 different accounts targeted from IP 172.16.0.55`]);

      console.log('✅ Pre-seeded 2 security alerts');
    }

    console.log('🎉 Supabase database seeding complete!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  }
}

seed();
