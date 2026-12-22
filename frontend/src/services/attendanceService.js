import api from './api.js';
import { cleanParams } from '../utils/params.js';

export const attendanceService = {
  sheet: (params) => api.get('/attendance/sheet', { params: cleanParams(params) }).then((r) => r.data),
  mark: (payload) => api.post('/attendance', payload).then((r) => r.data),
  student: (studentId, params) => api.get(`/attendance/student/${studentId}`, { params: cleanParams(params) }).then((r) => r.data),
  classSummary: (params) => api.get('/attendance/class-summary', { params: cleanParams(params) }).then((r) => r.data),
};
