export const TOKEN_KEY = 'sms_token';

// localStorage can throw (private mode, blocked storage), so every access is guarded
const guard = (fn, fallback = null) => {
  try {
    return fn();
  } catch {
    return fallback;
  }
};

export const tokenStorage = {
  get: () => guard(() => window.localStorage.getItem(TOKEN_KEY)),
  set: (token) => guard(() => window.localStorage.setItem(TOKEN_KEY, token)),
  clear: () => guard(() => window.localStorage.removeItem(TOKEN_KEY)),
};
