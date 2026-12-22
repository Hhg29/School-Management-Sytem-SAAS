import api from './api.js';
import { cleanParams } from '../utils/params.js';

export const subjectService = {
  list: (params) => api.get('/subjects', { params: cleanParams(params) }).then((r) => r.data),
  create: (payload) => api.post('/subjects', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/subjects/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/subjects/${id}`).then((r) => r.data),
};
