import api from './api';

export const monitoringService = {
  // Public
  listCategories: () => api.get('/updates/categories').then((r) => r.data),
  listPublishedUpdates: (params) => api.get('/updates', { params }).then((r) => r.data),
  getPublishedUpdate: (id) => api.get(`/updates/${id}`).then((r) => r.data),

  // Admin
  getDashboard: () => api.get('/admin/monitoring/dashboard').then((r) => r.data),
  updateConfig: (data) => api.put('/admin/monitoring/config', data).then((r) => r.data),
  syncAll: () => api.post('/admin/monitoring/sync').then((r) => r.data),
  syncSource: (id) => api.post(`/admin/monitoring/sources/${id}/sync`).then((r) => r.data),

  listSources: () => api.get('/admin/monitoring/sources').then((r) => r.data),
  createSource: (data) => api.post('/admin/monitoring/sources', data).then((r) => r.data),
  updateSource: (id, data) => api.patch(`/admin/monitoring/sources/${id}`, data).then((r) => r.data),
  deleteSource: (id) => api.delete(`/admin/monitoring/sources/${id}`).then((r) => r.data),

  listAdminCategories: () => api.get('/admin/monitoring/categories').then((r) => r.data),
  createCategory: (data) => api.post('/admin/monitoring/categories', data).then((r) => r.data),

  listUpdates: (params) => api.get('/admin/monitoring/updates', { params }).then((r) => r.data),
  editUpdate: (id, data) => api.patch(`/admin/monitoring/updates/${id}`, data).then((r) => r.data),
  approveUpdate: (id) => api.patch(`/admin/monitoring/updates/${id}/approve`).then((r) => r.data),
  bulkApproveUpdates: (data) => api.post('/admin/monitoring/updates/approve-bulk', data).then((r) => r.data),
  rejectUpdate: (id) => api.patch(`/admin/monitoring/updates/${id}/reject`).then((r) => r.data),
};
