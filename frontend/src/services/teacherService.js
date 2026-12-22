import api from './api.js';
import { cleanParams } from '../utils/params.js';

export const teacherService = {
  list: (params) => api.get('/teachers', { params: cleanParams(params) }).then((r) => r.data),
  create: (payload) => api.post('/teachers', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/teachers/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/teachers/${id}`).then((r) => r.data),
  myTimetable: () => api.get('/teachers/me/timetable').then((r) => r.data),
};
