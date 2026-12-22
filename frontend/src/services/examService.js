import api from './api.js';
import { cleanParams } from '../utils/params.js';

export const examService = {
  list: (params) => api.get('/exams', { params: cleanParams(params) }).then((r) => r.data),
  get: (id) => api.get(`/exams/${id}`).then((r) => r.data),
  create: (payload) => api.post('/exams', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/exams/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/exams/${id}`).then((r) => r.data),
  publish: (id, isPublished) => api.patch(`/exams/${id}/publish`, { isPublished }).then((r) => r.data),
};
