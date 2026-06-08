const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
require('dotenv').config();

// Init DB first
const { getDb, createSchema } = require('./database/db');
getDb(); 
createSchema().then(() => console.log('🚀 Database ready.'));

// Import routes
const authRoutes = require('./controllers/authController');
const usersRoutes = require('./controllers/usersController');
const logsRoutes = require('./controllers/logsController');
const alertsRoutes = require('./controllers/alertsController');
const adminRoutes = require('./controllers/adminController');
const adRoutes = require('./controllers/adController');
const terminalRoutes = require('./controllers/terminalController');
const systemRoutes = require('./controllers/systemController');

// Import alert worker
const { startAlertWorker } = require('./alertWorker');

const app = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ─────────────────────────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// ── API Routes ─────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/logs', logsRoutes);
app.use('/api/alerts', alertsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ad', adRoutes);
app.use('/api/system', systemRoutes);
app.use('/api/terminal', terminalRoutes);

// ── Health check (public) ──────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', version: '1.0.0', timestamp: new Date().toISOString() });
});

// ── API docs summary ───────────────────────────────────────────────────
app.get('/api', (req, res) => {
  res.json({
    name: 'IT Infrastructure Monitor API',
    version: '1.0.0',
    endpoints: {
      auth: ['POST /api/auth/login', 'GET /api/auth/me'],
      users: [
        'GET /api/users', 'GET /api/users/stats', 'GET /api/users/departments',
        'GET /api/users/export', 'GET /api/users/:username',
        'POST /api/users/create', 'POST /api/users/:username/unlock',
        'POST /api/users/:username/reset-password', 'DELETE /api/users/:username',
      ],
      logs: [
        'GET /api/logs', 'GET /api/logs/recent', 'GET /api/logs/export',
        'GET /api/logs/stats/hourly', 'GET /api/logs/stats/daily',
        'GET /api/logs/stats/attackers',
      ],
      alerts: [
        'GET /api/alerts', 'GET /api/alerts/unresolved',
        'POST /api/alerts/:id/resolve', 'POST /api/alerts/run-detection',
      ],
      admin: ['GET /api/admin/actions', 'GET /api/admin/health'],
    },
  });
});

// ── Global error handler ───────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[Unhandled Error]', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    timestamp: new Date().toISOString(),
  });
});

// ── 404 handler ────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.path}` });
});

// ── Start server ───────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log('');
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║   IT Infrastructure Monitor — Backend API        ║');
  console.log(`║   Running at: http://localhost:${PORT}              ║`);
  console.log('║   API Docs:   http://localhost:5000/api          ║');
  console.log('╚══════════════════════════════════════════════════╝');
  console.log('');

  // Start background alert detection
  startAlertWorker();

  // Start Telegram Bot listener
  const TelegramBotService = require('./services/telegramBotService');
  TelegramBotService.start();

  // Log system startup in audit trail
  const { AdminActionRepository } = require('./repositories/repositories');
  AdminActionRepository.log({
    actionType: 'SYSTEM_STARTUP',
    adminUsername: 'SYSTEM',
    details: 'IT Infrastructure Monitor Backend started. AD Integration active.',
    isSuccess: true
  });
});

module.exports = app;
