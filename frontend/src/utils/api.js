// frontend/src/utils/api.js
import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  timeout: 10000,
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-logout on 401
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data)  => api.post('/auth/register', data),
  login:    (data)  => api.post('/auth/login', data),
  me:       ()      => api.get('/auth/me'),
};

// ─── Transactions ─────────────────────────────────────────────────────────────
export const txAPI = {
  list:                   (params) => api.get('/transactions', { params }),
  get:                    (id)     => api.get(`/transactions/${id}`),
  create:                 (data)   => api.post('/transactions', data),
  update:                 (id, d)  => api.put(`/transactions/${id}`, d),
  delete:                 (id)     => api.delete(`/transactions/${id}`),
  recurringNotifications: ()       => api.get('/transactions/recurring-notifications'),
  exportCSV: () => api.get('/transactions/export/csv', { responseType: 'blob' }),
  globalSearch: (q) => api.get('/transactions/search/global', { params: { q } }),
};

// ─── Categories ───────────────────────────────────────────────────────────────
export const catAPI = {
  list:   ()       => api.get('/categories'),
  create: (data)   => api.post('/categories', data),
  delete: (id)     => api.delete(`/categories/${id}`),
};

// ─── Analytics ────────────────────────────────────────────────────────────────
export const analyticsAPI = {
  summary:      (params) => api.get('/analytics/summary', { params }),
  trends:       (params) => api.get('/analytics/trends',  { params }),
  topMerchants: (params) => api.get('/analytics/top-merchants', { params }),
  heatmap: (params) => api.get('/analytics/heatmap', { params }),
};

// ─── Budgets ──────────────────────────────────────────────────────────────────
export const budgetAPI = {
  list:   (params) => api.get('/budgets', { params }),
  upsert: (data)   => api.post('/budgets', data),
  delete: (id)     => api.delete(`/budgets/${id}`),
};

// ─── Insights ────────────────────────────────────────────────────────────────
export const insightsAPI = {
  get: (params) => api.get('/insights', { params }),
};

// ─── Goals ────────────────────────────────────────────────────────────────────
export const goalsAPI = {
  list:    ()          => api.get('/goals'),
  create:  (data)      => api.post('/goals', data),
  deposit: (id, data)  => api.patch(`/goals/${id}/deposit`, data),
  delete:  (id)        => api.delete(`/goals/${id}`),
};

// ─── Net Worth ────────────────────────────────────────────────────────────────
export const networthAPI = {
  get:    ()         => api.get('/networth'),
  create: (data)     => api.post('/networth', data),
  update: (id, data) => api.put(`/networth/${id}`, data),
  delete: (id)       => api.delete(`/networth/${id}`),
};

export default api;
