import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ── Auth ────────────────────────────────────────────────────────────────
export const authApi = {
  login: (username, password) => api.post('/auth/login', { username, password }),
  me: () => api.get('/auth/me'),
};

// ── Users ───────────────────────────────────────────────────────────────
export const usersApi = {
  getAll: (params) => api.get('/users', { params }),
  getStats: () => api.get('/users/stats'),
  getDepartments: () => api.get('/users/departments'),
  getGroups: () => api.get('/users/groups'),
  getById: (username) => api.get(`/users/${username}`),
  create: (data) => api.post('/users/create', data),
  update: (username, data) => api.patch(`/users/${username}`, data),
  unlock: (username) => api.post(`/users/${username}/unlock`),
  resetPassword: (username, newPassword) => api.post(`/users/${username}/reset-password`, { newPassword }),
  delete: (username) => api.delete(`/users/${username}`),
  exportCsv: (params) => {
    const qs = new URLSearchParams(params).toString();
    window.open(`${API_BASE}/users/export?${qs}&token=${localStorage.getItem('auth_token')}`, '_blank');
  },
};

// ── Logs ────────────────────────────────────────────────────────────────
export const logsApi = {
  getAll: (params) => api.get('/logs', { params }),
  getRecent: () => api.get('/logs/recent'),
  getHourlyStats: (hours = 24) => api.get('/logs/stats/hourly', { params: { hours } }),
  getDailyStats: (days = 7) => api.get('/logs/stats/daily', { params: { days } }),
  getTopAttackers: () => api.get('/logs/stats/attackers'),
  exportCsv: (params) => {
    const qs = new URLSearchParams(params).toString();
    window.open(`${API_BASE}/logs/export?${qs}&token=${localStorage.getItem('auth_token')}`, '_blank');
  },
};

// ── Alerts ──────────────────────────────────────────────────────────────
export const alertsApi = {
  getAll: (params) => api.get('/alerts', { params }),
  getUnresolved: () => api.get('/alerts/unresolved'),
  resolve: (id) => api.post(`/alerts/${id}/resolve`),
  runDetection: () => api.post('/alerts/run-detection'),
  testTelegram: () => api.post('/alerts/test-telegram'),
};

// ── Admin ───────────────────────────────────────────────────────────────
export const adminApi = {
  getActions: (limit) => api.get('/admin/actions', { params: { limit } }),
  getHealth: () => api.get('/admin/health'),
};

// ── Active Directory Metadata ──────────────────────────────────────────
export const adApi = {
  getOUs: () => api.get('/ad/ous'),
  createOU: (name, path) => api.post('/ad/ous/create', { name, path }),
  deleteOU: (dn) => api.post('/ad/ous/delete', { dn }),
  getGroups: () => api.get('/ad/groups'),
  createGroup: (data) => api.post('/ad/groups/create', data),
  deleteGroup: (dn) => api.post('/ad/groups/delete', { dn }),
  getGroupMembers: (dn) => api.get(`/ad/groups/${encodeURIComponent(dn)}/members`),
  addGroupMember: (groupDN, userDN) => api.post('/ad/groups/add-member', { groupDN, userDN }),
  removeGroupMember: (groupDN, userDN) => api.post('/ad/groups/remove-member', { groupDN, userDN }),
  getGPOs: () => api.get('/ad/gpos'),
  createGPO: (name) => api.post('/ad/gpos/create', { name }),
  deleteGPO: (guid) => api.post('/ad/gpos/delete', { guid }),
  linkGPO: (gpoName, targetDN) => api.post('/ad/gpos/link', { gpoName, targetDN }),
  unlinkGPO: (gpoName, targetDN) => api.post('/ad/gpos/unlink', { gpoName, targetDN }),
  getHealth: () => api.get('/ad/health'),
};

export const terminalApi = {
  execute: (command) => api.post('/terminal/exec', { command }),
};

export const systemApi = {
  getServices: () => api.get('/system/services'),
  controlService: (name, action) => api.post('/system/services/control', { name, action }),
};

export default api;
