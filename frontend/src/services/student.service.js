import api from './api';

export const studentService = {
  getBookmarks: () => api.get('/student/bookmarks').then((r) => r.data),
  addBookmark: (resourceId) => api.post(`/student/bookmarks/${resourceId}`).then((r) => r.data),
  removeBookmark: (resourceId) => api.delete(`/student/bookmarks/${resourceId}`).then((r) => r.data),
  getRecentlyViewed: () => api.get('/student/recently-viewed').then((r) => r.data),
  getDownloads: () => api.get('/student/downloads').then((r) => r.data),
  getSearchHistory: () => api.get('/student/search-history').then((r) => r.data),
  clearSearchHistory: () => api.delete('/student/search-history').then((r) => r.data),
  submitReport: (payload) => api.post('/student/reports', payload).then((r) => r.data),

  adminListReports: (params) => api.get('/admin/reports', { params }).then((r) => r.data),
  adminUpdateReport: (id, data) => api.patch(`/admin/reports/${id}`, data).then((r) => r.data),
};
