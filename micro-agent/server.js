const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

// Bắt lỗi toàn cục để không bị crash im lặng
process.on('uncaughtException', (err) => {
  console.error('🔥 LỖI NGHIÊM TRỌNG (Uncaught Exception):', err.message);
  console.error(err.stack);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('🔥 LỖI HỨA HẸN (Unhandled Rejection):', reason);
});

const powershell = require('./powershellService');

const app = express();
const PORT = process.env.PORT || 5001;
const API_KEY = process.env.API_KEY || 'secret-agent-key-123';

app.use(helmet());
app.use(cors());
app.use(express.json());

// Request logger
app.use((req, res, next) => {
  console.log(`[REQ] ${req.method} ${req.path}`);
  next();
});

// API Key Middleware
app.use((req, res, next) => {
  const key = req.headers['x-api-key'];
  if (!key || key !== API_KEY) {
    console.warn(`[AUTH FAILED] Attempt with key: ${key}`);
    return res.status(401).json({ success: false, message: 'Unauthorized. Invalid API Key.' });
  }
  next();
});

// Routes
app.get('/api/ad/users', async (req, res) => {
  const result = await powershell.getADUsers();
  res.json(result);
});

app.get('/api/ad/ous', async (req, res) => {
  const result = await powershell.getADOUs();
  res.json(result);
});

app.get('/api/ad/groups', async (req, res) => {
  const result = await powershell.getADGroups();
  res.json(result);
});

app.get('/api/ad/gpos', async (req, res) => {
  const result = await powershell.getADGPOs();
  res.json(result);
});

app.get('/api/ad/events', async (req, res) => {
  const hours = parseInt(req.query.hours) || 24;
  const result = await powershell.getSecurityEvents(hours);
  res.json(result);
});

app.post('/api/ad/unlock', async (req, res) => {
  const { username } = req.body;
  if (!username) return res.status(400).json({ success: false, message: 'Username is required' });
  const result = await powershell.unlockAccount(username);
  res.json(result);
});

app.post('/api/ad/create', async (req, res) => {
  const result = await powershell.createADUser(req.body);
  res.json(result);
});

app.post('/api/ad/reset', async (req, res) => {
  const { username, newPassword } = req.body;
  if (!username || !newPassword) return res.status(400).json({ success: false, message: 'Missing fields' });
  const result = await powershell.resetPassword(username, newPassword);
  res.json(result);
});

app.post('/api/terminal/exec', async (req, res) => {
  const { command } = req.body;
  if (!command) return res.status(400).json({ error: 'Command is required' });
  
  console.log(`[TERMINAL] Executing: ${command}`);
  const result = await powershell.executeCommand(command);
  res.json(result);
});

app.get('/api/system/health', async (req, res) => {
  const result = await powershell.getSystemHealth();
  res.json(result);
});

// New AD Management Routes
app.get('/api/ad/groups/:dn/members', async (req, res) => {
  const result = await powershell.getGroupMembers(req.params.dn);
  res.json(result);
});

app.post('/api/ad/groups/add-member', async (req, res) => {
  const { groupDN, userDN } = req.body;
  if (!groupDN || !userDN) return res.status(400).json({ success: false, message: 'Missing groupDN or userDN' });
  const result = await powershell.addGroupMember(groupDN, userDN);
  res.json(result);
});

app.post('/api/ad/groups/remove-member', async (req, res) => {
  const { groupDN, userDN } = req.body;
  if (!groupDN || !userDN) return res.status(400).json({ success: false, message: 'Missing groupDN or userDN' });
  const result = await powershell.removeGroupMember(groupDN, userDN);
  res.json(result);
});

app.post('/api/ad/ous/create', async (req, res) => {
  const { name, path } = req.body;
  if (!name || !path) return res.status(400).json({ success: false, message: 'Missing name or path' });
  const result = await powershell.createOU(name, path);
  res.json(result);
});

app.post('/api/ad/ous/delete', async (req, res) => {
  const { dn } = req.body;
  if (!dn) return res.status(400).json({ success: false, message: 'Missing dn' });
  const result = await powershell.deleteOU(dn);
  res.json(result);
});

app.post('/api/ad/groups/create', async (req, res) => {
  const { name, path, category, scope } = req.body;
  if (!name || !path) return res.status(400).json({ success: false, message: 'Missing name or path' });
  const result = await powershell.createGroup(name, path, category, scope);
  res.json(result);
});

app.post('/api/ad/groups/delete', async (req, res) => {
  const { dn } = req.body;
  if (!dn) return res.status(400).json({ success: false, message: 'Missing dn' });
  const result = await powershell.deleteGroup(dn);
  res.json(result);
});

app.get('/api/system/services', async (req, res) => {
  const result = await powershell.getServices();
  res.json(result);
});

app.post('/api/system/services/control', async (req, res) => {
  const { name, action } = req.body;
  if (!name || !action) return res.status(400).json({ success: false, message: 'Missing name or action' });
  const result = await powershell.controlService(name, action);
  res.json(result);
});

app.post('/api/ad/gpos/link', async (req, res) => {
  const { gpoName, targetDN } = req.body;
  if (!gpoName || !targetDN) return res.status(400).json({ success: false, message: 'Missing gpoName or targetDN' });
  const result = await powershell.linkGPO(gpoName, targetDN);
  res.json(result);
});

app.post('/api/ad/gpos/unlink', async (req, res) => {
  const { gpoName, targetDN } = req.body;
  if (!gpoName || !targetDN) return res.status(400).json({ success: false, message: 'Missing gpoName or targetDN' });
  const result = await powershell.unlinkGPO(gpoName, targetDN);
  res.json(result);
});

app.post('/api/ad/gpos/create', async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ success: false, message: 'Missing GPO name' });
  const result = await powershell.createGPO(name);
  res.json(result);
});

app.post('/api/ad/gpos/delete', async (req, res) => {
  const { guid } = req.body;
  if (!guid) return res.status(400).json({ success: false, message: 'Missing GPO GUID' });
  const result = await powershell.deleteGPO(guid);
  res.json(result);
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[Micro-Agent] Running on port ${PORT}`);
  console.log(`[Micro-Agent] Listening on all network interfaces (VPN ready)`);
});
