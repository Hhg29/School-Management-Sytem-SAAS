import api from './api.js';
import { cleanParams } from '../utils/params.js';

export const announcementService = {
  list: (params) => api.get('/announcements', { params: cleanParams(params) }).then((r) => r.data),
  create: (payload) => api.post('/announcements', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/announcements/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/announcements/${id}`).then((r) => r.data),
};
