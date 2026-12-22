import api from './api.js';
import { cleanParams } from '../utils/params.js';

export const feeService = {
  list: (params) => api.get('/fees', { params: cleanParams(params) }).then((r) => r.data),
  summary: (params) => api.get('/fees/summary', { params: cleanParams(params) }).then((r) => r.data),
  get: (id) => api.get(`/fees/${id}`).then((r) => r.data),
  create: (payload) => api.post('/fees', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/fees/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/fees/${id}`).then((r) => r.data),
  generate: (payload) => api.post('/fees/generate', payload).then((r) => r.data),
  pay: (id, payload) => api.post(`/fees/${id}/payments`, payload).then((r) => r.data),
  voidPayment: (id, paymentId) => api.delete(`/fees/${id}/payments/${paymentId}`).then((r) => r.data),
  structures: (params) => api.get('/fees/structures', { params: cleanParams(params) }).then((r) => r.data),
  createStructure: (payload) => api.post('/fees/structures', payload).then((r) => r.data),
  updateStructure: (id, payload) => api.put(`/fees/structures/${id}`, payload).then((r) => r.data),
};
