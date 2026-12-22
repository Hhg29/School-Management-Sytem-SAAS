import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import useAuth from '../../hooks/useAuth.js';
import Spinner from '../../components/common/Spinner.jsx';
import { APP } from '../../config/app.js';
import { cn } from '../../utils/cn.js';

// Shown only by `npm run dev`; the accounts come from the seed script (npm run seed in the backend)
const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@school.com', password: 'admin123' },
  { label: 'Teacher', email: 'teacher@school.com', password: 'teacher123' },
  { label: 'Student', email: 'student@school.com', password: 'student123' },
];

const BrandMark = ({ className }) => (
  <span className={cn('flex h-9 w-9 items-center justify-center rounded-md bg-highlighter-400 font-display text-lg font-bold text-cover-900', className)}>
    {APP.schoolName.charAt(0)}
  </span>
);

export default function Login() {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const emailRef = useRef(null);

  useEffect(() => {
    document.title = `Sign in - ${APP.schoolName}`;
    emailRef.current?.focus();
  }, []);

  const update = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setError('');
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    const email = form.email.trim();

    const problems = {};
    if (!email) problems.email = 'Enter your email address';
    if (!form.password) problems.password = 'Enter your password';
    if (Object.keys(problems).length) {
      setFieldErrors(problems);
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      // On success the auth state changes and <PublicOnlyRoute> sends the user to their dashboard
      await login(email, form.password);
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.fieldErrors || {});
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
      {/* Ruled exercise-book page */}
      <aside className="notebook relative hidden bg-cover-900 pl-24 pr-16 pt-6 text-white lg:block">
        <div className="flex h-10 items-center gap-3">
          <BrandMark />
          <span className="font-display text-lg font-semibold">{APP.schoolName}</span>
        </div>
        <div className="h-40" />
        <h2 className="max-w-md font-display text-[28px] font-semibold leading-[40px] text-white">
          Attendance, marks and fees, kept in one place.
        </h2>
        <p className="mt-[40px] max-w-sm text-base leading-[40px] text-white/70">
          Sign in with the account the school office gave you.
        </p>
      </aside>

      <main className="flex items-center justify-center bg-white px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <BrandMark className="bg-cover-900 text-highlighter-400" />
            <span className="font-display text-lg font-semibold">{APP.schoolName}</span>
          </div>

          <h1 className="text-3xl">Sign in</h1>
          <p className="mt-2 text-sm text-ink-muted">Enter your email and password to continue.</p>

          {error && (
            <div role="alert" className="mt-6 flex items-start gap-2.5 rounded-md border border-margin-200 bg-margin-50 px-3 py-2.5 text-sm text-margin-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="label">Email</label>
              <input
                id="email"
                ref={emailRef}
                type="email"
                inputMode="email"
                autoComplete="username"
                value={form.email}
                onChange={update('email')}
                className={cn('input', fieldErrors.email && 'input-error')}
                placeholder="name@school.com"
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'email-error' : undefined}
              />
              {fieldErrors.email && <p id="email-error" className="field-error">{fieldErrors.email}</p>}
            </div>

            <div>
              <label htmlFor="password" className="label">Password</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={form.password}
                  onChange={update('password')}
                  className={cn('input pr-10', fieldErrors.password && 'input-error')}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-ink-muted hover:text-ink"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
              {fieldErrors.password && <p id="password-error" className="field-error">{fieldErrors.password}</p>}
            </div>

            <button type="submit" className="btn btn-primary w-full py-2.5" disabled={submitting}>
              {submitting && <Spinner />}
              {submitting ? 'Signing in' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-sm text-ink-muted">Forgot your password? Ask the school office to reset it for you.</p>

          {import.meta.env.DEV && (
            <div className="mt-8 border-t border-rule pt-5">
              <p className="text-sm font-medium text-ink-soft">Try a demo account</p>
              <p className="field-hint">Fills the form for you. Run the backend seed script first.</p>
              <div className="mt-3 flex gap-2">
                {DEMO_ACCOUNTS.map((account) => (
                  <button
                    key={account.label}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setForm({ email: account.email, password: account.password });
                      setError('');
                      setFieldErrors({});
                    }}
                  >
                    {account.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
