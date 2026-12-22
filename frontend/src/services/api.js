import axios from 'axios';
import { APP } from '../config/app.js';
import { tokenStorage } from '../utils/storage.js';

// Normalised error thrown by every API call: always has a readable `message`
export class ApiRequestError extends Error {
  constructor(message, { status = 0, errors = [], code } = {}) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.errors = errors;
    this.code = code;
  }

  // { 'guardian.phone': 'Guardian phone is required', ... } for showing messages next to inputs
  get fieldErrors() {
    return Object.fromEntries(this.errors.map((e) => [e.field, e.message]));
  }
}

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') =>
  (error && error.message) || fallback;

const toApiError = (error) => {
  if (error.response) {
    const { status, data } = error.response;
    return new ApiRequestError((data && data.message) || `Request failed (${status})`, {
      status,
      errors: (data && data.errors) || [],
    });
  }
  if (error.code === 'ECONNABORTED') {
    return new ApiRequestError('The request took too long. Please try again.', { code: error.code });
  }
  return new ApiRequestError('Cannot reach the server. Check your connection, or that the API is running.', {
    code: error.code,
  });
};

const api = axios.create({
  baseURL: APP.apiUrl,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

// The AuthContext registers what should happen when the server says the session is no longer valid
let unauthorizedHandler = null;
export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error)) return Promise.reject(error);

    const status = error.response && error.response.status;
    // Calls flagged skipAuthRedirect (login, change password) use 401 for "wrong password", not "session over"
    if (status === 401 && !(error.config && error.config.skipAuthRedirect) && tokenStorage.get()) {
      tokenStorage.clear();
      if (unauthorizedHandler) unauthorizedHandler(error.response.data && error.response.data.message);
    }
    return Promise.reject(toApiError(error));
  }
);

export default api;
