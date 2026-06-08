const { Pool } = require('pg');
require('dotenv').config();

let pool;

function getDb() {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    
    if (connectionString) {
      console.log('📡 Connecting to Supabase (PostgreSQL)...');
      pool = new Pool({
        connectionString,
        ssl: {
          rejectUnauthorized: false // Required for Supabase/Render
        }
      });
    } else {
      console.error('❌ DATABASE_URL not found in .env. Please provide Supabase connection string.');
      throw new Error('Database connection failed');
    }
  }
  return pool;
}

async function createSchema() {
  const schema = `
    CREATE TABLE IF NOT EXISTS admin_accounts (
      id SERIAL PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      display_name TEXT,
      role TEXT DEFAULT 'admin',
      last_login TIMESTAMP,
      created_at TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS ad_users (
      id SERIAL PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      display_name TEXT,
      email TEXT,
      department TEXT,
      title TEXT,
      groups TEXT,
      is_locked INTEGER DEFAULT 0,
      is_enabled INTEGER DEFAULT 1,
      bad_pwd_count INTEGER DEFAULT 0,
      last_logon TIMESTAMP,
      updated_at TIMESTAMP DEFAULT NOW(),
      created_at TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS security_events (
      id SERIAL PRIMARY KEY,
      event_id INTEGER NOT NULL,
      username TEXT,
      source_ip TEXT,
      workstation_name TEXT,
      timestamp TIMESTAMP DEFAULT NOW(),
      message TEXT,
      is_success INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT NOW()
    );

    -- Optional: Unique constraint to prevent duplicate event logs
    -- ALTER TABLE security_events ADD CONSTRAINT unique_event UNIQUE (event_id, username, timestamp);

    CREATE TABLE IF NOT EXISTS security_alerts (
      id SERIAL PRIMARY KEY,
      alert_type TEXT NOT NULL,
      username TEXT,
      source_ip TEXT,
      fail_count INTEGER DEFAULT 0,
      severity TEXT,
      details TEXT,
      is_resolved INTEGER DEFAULT 0,
      detected_at TIMESTAMP DEFAULT NOW(),
      resolved_at TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS admin_actions (
      id SERIAL PRIMARY KEY,
      action_type TEXT NOT NULL,
      target_username TEXT,
      admin_username TEXT,
      details TEXT,
      is_success INTEGER DEFAULT 1,
      error_message TEXT,
      timestamp TIMESTAMP DEFAULT NOW()
    );
  `;

  try {
    const db = getDb();
    await db.query(schema);
    console.log('✅ Database schema verified/created.');
  } catch (err) {
    console.error('❌ Error creating schema:', err.message);
  }
}

// Helper to execute queries (compatible with the new async repository style)
async function query(text, params) {
  const start = Date.now();
  const db = getDb();
  try {
    const res = await db.query(text, params);
    const duration = Date.now() - start;
    return res;
  } catch (err) {
    console.error('❌ Database Query Error:', err.message);
    throw err;
  }
}

module.exports = { getDb, createSchema, query };
