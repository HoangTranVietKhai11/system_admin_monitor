const axios = require('axios');
require('dotenv').config();

const AGENT_API_URL = process.env.AGENT_API_URL || 'http://localhost:5001';
const AGENT_API_KEY = process.env.AGENT_API_KEY || 'secret-agent-key-123';

const agentClient = axios.create({
  baseURL: AGENT_API_URL,
  timeout: 30000,
  headers: {
    'x-api-key': AGENT_API_KEY,
    'Content-Type': 'application/json'
  }
});

async function getADUsers() {
  try {
    const res = await agentClient.get('/api/ad/users');
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] getADUsers error:', err.message);
    return { fromAD: false, users: [] };
  }
}

async function getSecurityEvents(hours = 24) {
  try {
    const res = await agentClient.get('/api/ad/events', { params: { hours } });
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] getSecurityEvents error:', err.message);
    return { fromPS: false, events: [] };
  }
}

async function unlockAccount(username) {
  try {
    const res = await agentClient.post('/api/ad/unlock', { username });
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] unlockAccount error:', err.message);
    return { success: false, error: err.message };
  }
}

async function createADUser(userData) {
  try {
    const res = await agentClient.post('/api/ad/create', userData);
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] createADUser error:', err.message);
    return { success: false, error: err.message };
  }
}

async function resetPassword(username, newPassword) {
  try {
    const res = await agentClient.post('/api/ad/reset', { username, newPassword });
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] resetPassword error:', err.message);
    return { success: false, error: err.message };
  }
}

async function getADOUs() {
  try {
    const res = await agentClient.get('/api/ad/ous');
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] getADOUs error:', err.message);
    return { success: false, data: [] };
  }
}

async function getADGroups() {
  try {
    const res = await agentClient.get('/api/ad/groups');
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] getADGroups error:', err.message);
    return { success: false, data: [] };
  }
}

async function getADGPOs() {
  try {
    const res = await agentClient.get('/api/ad/gpos');
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] getADGPOs error:', err.message);
    return { success: false, data: [] };
  }
}

async function executeHealthCheck() {
  try {
    const res = await agentClient.get('/api/system/health');
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] executeHealthCheck error:', err.message);
    return { success: false, error: err.message };
  }
}

async function executeTerminalCommand(command) {
  try {
    const res = await agentClient.post('/api/terminal/exec', { command });
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] executeTerminalCommand error:', err.message);
    return { success: false, error: err.message };
  }
}

async function createOU(name, path) {
  try {
    const res = await agentClient.post('/api/ad/ous/create', { name, path });
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] createOU error:', err.message);
    return { success: false, error: err.message };
  }
}

async function getGroupMembers(groupDN) {
  try {
    const res = await agentClient.get(`/api/ad/groups/${encodeURIComponent(groupDN)}/members`);
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] getGroupMembers error:', err.message);
    return { success: false, error: err.message };
  }
}

async function addGroupMember(groupDN, userDN) {
  try {
    const res = await agentClient.post('/api/ad/groups/add-member', { groupDN, userDN });
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] addGroupMember error:', err.message);
    return { success: false, error: err.message };
  }
}

async function removeGroupMember(groupDN, userDN) {
  try {
    const res = await agentClient.post('/api/ad/groups/remove-member', { groupDN, userDN });
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] removeGroupMember error:', err.message);
    return { success: false, error: err.message };
  }
}

async function createGroup(name, path, category, scope) {
  try {
    const res = await agentClient.post('/api/ad/groups/create', { name, path, category, scope });
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] createGroup error:', err.message);
    return { success: false, error: err.message };
  }
}

async function deleteGroup(dn) {
  try {
    const res = await agentClient.post('/api/ad/groups/delete', { dn });
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] deleteGroup error:', err.message);
    return { success: false, error: err.message };
  }
}

async function deleteOU(dn) {
  try {
    const res = await agentClient.post('/api/ad/ous/delete', { dn });
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] deleteOU error:', err.message);
    return { success: false, error: err.message };
  }
}

async function getServices() {
  try {
    const res = await agentClient.get('/api/system/services');
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] getServices error:', err.message);
    return { success: false, error: err.message };
  }
}

async function controlService(name, action) {
  try {
    const res = await agentClient.post('/api/system/services/control', { name, action });
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] controlService error:', err.message);
    return { success: false, error: err.message };
  }
}

async function linkGPO(gpoName, targetDN) {
  try {
    const res = await agentClient.post('/api/ad/gpos/link', { gpoName, targetDN });
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] linkGPO error:', err.message);
    return { success: false, error: err.message };
  }
}

async function unlinkGPO(gpoName, targetDN) {
  try {
    const res = await agentClient.post('/api/ad/gpos/unlink', { gpoName, targetDN });
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] unlinkGPO error:', err.message);
    return { success: false, error: err.message };
  }
}

async function createGPO(name) {
  try {
    const res = await agentClient.post('/api/ad/gpos/create', { name });
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] createGPO error:', err.message);
    return { success: false, error: err.message };
  }
}

async function deleteGPO(guid) {
  try {
    const res = await agentClient.post('/api/ad/gpos/delete', { guid });
    return res.data;
  } catch (err) {
    console.error('[Micro-Agent] deleteGPO error:', err.message);
    return { success: false, error: err.message };
  }
}

module.exports = {
  getADUsers,
  getADOUs,
  getADGroups,
  getADGPOs,
  getSecurityEvents,
  unlockAccount,
  createADUser,
  resetPassword,
  executeTerminalCommand,
  executeHealthCheck,
  createOU,
  deleteOU,
  getServices,
  controlService,
  linkGPO,
  unlinkGPO,
  createGPO,
  deleteGPO,
  getGroupMembers,
  addGroupMember,
  removeGroupMember,
  createGroup,
  deleteGroup
};
