const PLACEHOLDER_SECRET = 'change_this_to_a_long_random_string';

// CORS_ORIGIN is the preferred name; CLIENT_URL is still accepted as an alias.
const rawCorsOrigin = () => process.env.CORS_ORIGIN || process.env.CLIENT_URL;

export const getAllowedOrigins = () =>
  (rawCorsOrigin() || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

/**
 * Startup environment check. Returns { errors, warnings }.
 * - errors   -> server must not start (it would hang, reject every login, or be blocked by browsers)
 * - warnings -> server starts, but something will probably go wrong later
 */
export const validateEnv = () => {
  const isProd = process.env.NODE_ENV === 'production';
  const errors = [];
  const warnings = [];

  // 1. MONGO_URI
  if (!process.env.MONGO_URI) {
    errors.push('MONGO_URI is not set. The API cannot connect to MongoDB (use your Atlas connection string in production).');
  }

  // 2. JWT_SECRET
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    errors.push('JWT_SECRET is not set. Every login would fail because tokens cannot be signed or verified.');
  } else {
    if (secret === PLACEHOLDER_SECRET) {
      (isProd ? errors : warnings).push('JWT_SECRET is still the example placeholder. Generate a real random secret.');
    }
    if (isProd && secret.length < 32) {
      errors.push('JWT_SECRET must be at least 32 characters long in production.');
    }
  }

  // 3. CORS_ORIGIN (frontend URL)
  if (!rawCorsOrigin()) {
    (isProd ? errors : warnings).push(
      'CORS_ORIGIN is not set. Browsers will block every request from your frontend (defaulting to http://localhost:5173 for now).'
    );
  } else {
    for (const origin of getAllowedOrigins()) {
      let parsed;
      try {
        parsed = new URL(origin);
      } catch {
        errors.push(`CORS_ORIGIN contains an invalid URL: "${origin}". Use full origins like https://my-school.vercel.app (no "*").`);
        continue;
      }
      if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== origin) {
        errors.push(`CORS_ORIGIN entry "${origin}" must be an origin only (scheme + host + optional port, no path).`);
      } else if (isProd && parsed.hostname === 'localhost') {
        warnings.push(`CORS_ORIGIN contains "${origin}" while NODE_ENV=production. Is that intentional?`);
      }
    }
  }

  return { errors, warnings };
};
