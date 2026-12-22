import rateLimit from 'express-rate-limit';

const buildLimiter = (options) =>
  rateLimit({
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    ...options,
  });

// General protection for the whole API
export const apiLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  message: { success: false, message: 'Too many requests. Please try again later.' },
});

// Brute-force protection for login (failed attempts only)
export const loginLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: 'Too many failed login attempts. Please try again in 15 minutes.',
  },
});
