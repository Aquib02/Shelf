import api from './api';

export const adminService = {
  getStats: () => api.get('/admin/stats').then((r) => r.data),
  getAuditLogs: (params) => api.get('/admin/audit-logs', { params }).then((r) => r.data),

  listUniversities: (params) => api.get('/admin/universities', { params }).then((r) => r.data),
  createUniversity: (data) => api.post('/admin/universities', data).then((r) => r.data),
  updateUniversity: (id, data) => api.patch(`/admin/universities/${id}`, data).then((r) => r.data),
  deleteUniversity: (id, hard = false) =>
    api.delete(`/admin/universities/${id}`, { params: { hard } }).then((r) => r.data),
  upsertStructure: (id, data) => api.put(`/admin/universities/${id}/structure`, data).then((r) => r.data),

  listFaculties: (params) => api.get('/admin/faculties', { params }).then((r) => r.data),
  createFaculty: (data) => api.post('/admin/faculties', data).then((r) => r.data),
  deleteFaculty: (id) => api.delete(`/admin/faculties/${id}`).then((r) => r.data),

  listCourses: (params) => api.get('/admin/courses', { params }).then((r) => r.data),
  createCourse: (data) => api.post('/admin/courses', data).then((r) => r.data),
  updateCourse: (id, data) => api.patch(`/admin/courses/${id}`, data).then((r) => r.data),
  deleteCourse: (id) => api.delete(`/admin/courses/${id}`).then((r) => r.data),

  listBranches: (params) => api.get('/admin/branches', { params }).then((r) => r.data),
  createBranch: (data) => api.post('/admin/branches', data).then((r) => r.data),
  updateBranch: (id, data) => api.patch(`/admin/branches/${id}`, data).then((r) => r.data),
  deleteBranch: (id) => api.delete(`/admin/branches/${id}`).then((r) => r.data),

  listPeriods: (params) => api.get('/admin/periods', { params }).then((r) => r.data),
  createPeriod: (data) => api.post('/admin/periods', data).then((r) => r.data),
  updatePeriod: (id, data) => api.patch(`/admin/periods/${id}`, data).then((r) => r.data),
  deletePeriod: (id) => api.delete(`/admin/periods/${id}`).then((r) => r.data),

  listSubjects: (params) => api.get('/admin/subjects', { params }).then((r) => r.data),
  createSubject: (data) => api.post('/admin/subjects', data).then((r) => r.data),
  updateSubject: (id, data) => api.patch(`/admin/subjects/${id}`, data).then((r) => r.data),
  deleteSubject: (id) => api.delete(`/admin/subjects/${id}`).then((r) => r.data),

  downloadAcademicTemplate: (type) =>
    api.get(`/admin/academic-import/${type}/template`, { responseType: 'blob' }).then((r) => r.data),
  previewAcademicImport: (type, formData) =>
    api
      .post(`/admin/academic-import/${type}/preview`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  confirmAcademicImport: (type, formData) =>
    api
      .post(`/admin/academic-import/${type}/confirm`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
};
