import api from './api';

export const resourceService = {
  listCategories: () => api.get('/resources/categories').then((r) => r.data),
  search: (params) => api.get('/resources/search', { params }).then((r) => r.data),
  suggestions: (q) => api.get('/resources/suggestions', { params: { q } }).then((r) => r.data),
  listPublished: (params) => api.get('/resources', { params }).then((r) => r.data),
  getMetadata: (id) => api.get(`/resources/${id}`).then((r) => r.data),
  accessResource: (id, download = false) =>
    api.get(`/resources/${id}/access`, { params: download ? { download: '1' } : {} }).then((r) => r.data),
  fetchFileBlob: (id, download = false) =>
    api
      .get(`/resources/${id}/file`, {
        params: download ? { download: '1' } : {},
        responseType: 'blob',
      })
      .then((r) => r.data),

  adminList: (params) => api.get('/admin/resources', { params }).then((r) => r.data),
  createDirect: (formData, onUploadProgress) =>
    api
      .post('/admin/resources/direct', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress,
      })
      .then((r) => r.data),
  createExternal: (data) => api.post('/admin/resources/external', data).then((r) => r.data),
  updateResource: (id, data) => api.patch(`/admin/resources/${id}`, data).then((r) => r.data),
  updateVerification: (id, verificationStatus) =>
    api.patch(`/admin/resources/${id}/verification`, { verificationStatus }).then((r) => r.data),
  updatePublication: (id, publicationStatus) =>
    api.patch(`/admin/resources/${id}/publication`, { publicationStatus }).then((r) => r.data),
  bulkPublication: (resourceIds, publicationStatus) =>
    api.patch('/admin/resources/bulk-status', { resourceIds, publicationStatus }).then((r) => r.data),
  deleteResource: (id) => api.delete(`/admin/resources/${id}`).then((r) => r.data),

  previewBulk: (formData) =>
    api
      .post('/admin/resources/bulk-preview', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  executeBulk: (formData) =>
    api
      .post('/admin/resources/bulk-import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  createCategory: (data) => api.post('/admin/resources/categories', data).then((r) => r.data),
};
