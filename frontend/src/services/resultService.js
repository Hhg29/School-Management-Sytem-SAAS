import api from './api.js';

export const resultService = {
  sheet: (examId) => api.get(`/results/exam/${examId}/sheet`).then((r) => r.data),
  save: (examId, entries) => api.put(`/results/exam/${examId}`, { entries }).then((r) => r.data),
  forExam: (examId) => api.get(`/results/exam/${examId}`).then((r) => r.data),
  forStudent: (studentId) => api.get(`/results/student/${studentId}`).then((r) => r.data),
  reportCard: (examId, studentId) => api.get(`/results/report-card/${examId}/${studentId}`).then((r) => r.data),
};
