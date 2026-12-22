import api from './api.js';

export const authService = {
  login: (email, password) =>
    api.post('/auth/login', { email, password }, { skipAuthRedirect: true }).then((r) => r.data),

  logout: () => api.post('/auth/logout', null, { skipAuthRedirect: true }).then((r) => r.data),

  me: () => api.get('/auth/me').then((r) => r.data),

  updateProfile: (payload) => api.put('/auth/profile', payload).then((r) => r.data),

  changePassword: (currentPassword, newPassword) =>
    api.put('/auth/change-password', { currentPassword, newPassword }, { skipAuthRedirect: true }).then((r) => r.data),
};
