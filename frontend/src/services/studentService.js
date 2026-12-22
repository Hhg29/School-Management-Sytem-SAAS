import api from './api.js';
import { cleanParams } from '../utils/params.js';

export const studentService = {
  list: (params) => api.get('/students', { params: cleanParams(params) }).then((r) => r.data),
  get: (id) => api.get(`/students/${id}`).then((r) => r.data),
  create: (payload) => api.post('/students', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/students/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/students/${id}`).then((r) => r.data),
};
