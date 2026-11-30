import api from './api';

export const universityService = {
  list: (params) => api.get('/universities', { params }).then((r) => r.data),
  getByIdOrSlug: (idOrSlug) => api.get(`/universities/${idOrSlug}`).then((r) => r.data),
  getStructure: (id) => api.get(`/universities/${id}/structure`).then((r) => r.data),
  getSubjects: (id, params) => api.get(`/universities/${id}/subjects`, { params }).then((r) => r.data),
};
