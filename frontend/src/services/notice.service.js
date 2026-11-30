import api from './api';

export const noticeService = {
  listPublished: (params) => api.get('/notices', { params }).then((r) => r.data),
  adminList: (params) => api.get('/admin/notices', { params }).then((r) => r.data),
  createManual: (data) => api.post('/admin/notices', data).then((r) => r.data),
  verifyPublish: (id, data) => api.patch(`/admin/notices/${id}/verify-publish`, data).then((r) => r.data),
  deleteNotice: (id) => api.delete(`/admin/notices/${id}`).then((r) => r.data),

  listNotifications: () => api.get('/notifications').then((r) => r.data),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  getPreferences: () => api.get('/notifications/preferences').then((r) => r.data),
  updatePreferences: (data) => api.put('/notifications/preferences', data).then((r) => r.data),
  adminSendNotification: (data) => api.post('/admin/notices/notifications/send', data).then((r) => r.data),
};
