import api from './api';

export const cmsService = {
  getPublicSiteConfig: () => api.get('/cms/site').then((r) => r.data),
  getPublicPage: (slug) => api.get(`/cms/pages/${slug}`).then((r) => r.data),

  adminGetCms: () => api.get('/admin/cms').then((r) => r.data),
  upsertPage: (slug, data) => api.put(`/admin/cms/pages/${slug}`, data).then((r) => r.data),
  updateSections: (sections) => api.put('/admin/cms/sections', { sections }).then((r) => r.data),
  updateTheme: (data) => api.put('/admin/cms/theme', data).then((r) => r.data),

  getAnalytics: (params) => api.get('/admin/analytics', { params }).then((r) => r.data),
  exportAnalyticsCsv: () =>
    api.get('/admin/analytics/export', { responseType: 'blob' }).then((r) => r.data),
};
