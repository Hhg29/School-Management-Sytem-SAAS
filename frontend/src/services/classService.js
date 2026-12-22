import api from './api.js';
import { cleanParams } from '../utils/params.js';

export const classService = {
  list: (params) => api.get('/classes', { params: cleanParams(params) }).then((r) => r.data),
  get: (id) => api.get(`/classes/${id}`).then((r) => r.data),
  students: (id) => api.get(`/classes/${id}/students`).then((r) => r.data),
  create: (payload) => api.post('/classes', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/classes/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/classes/${id}`).then((r) => r.data),
  setSubjects: (id, subjects) => api.put(`/classes/${id}/subjects`, { subjects }).then((r) => r.data),
  setTimetable: (id, timetable) => api.put(`/classes/${id}/timetable`, { timetable }).then((r) => r.data),
};
