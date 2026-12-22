import { useState } from 'react';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth.js';
import PageHeader from '../../components/common/PageHeader.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import { ROLE_LABELS } from '../../config/roles.js';
import { formatDateTime } from '../../utils/format.js';
import { cn } from '../../utils/cn.js';

function Section({ title, description, children }) {
  return (
    <section className="grid gap-6 border-b border-rule py-8 last:border-b-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <div>
        <h2 className="text-lg">{title}</h2>
        <p className="mt-1 max-w-xs text-sm text-ink-muted">{description}</p>
      </div>
      <div className="max-w-lg">{children}</div>
    </section>
  );
}

function Field({ id, label, error, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      {children}
      {error ? <p className="field-error">{error}</p> : hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}

function AccountForm() {
  const { user, profile, updateProfile } = useAuth();
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const identity = [
    ['Email', user.email],
    ['Role', ROLE_LABELS[user.role]],
    profile && profile.employeeId && ['Employee ID', profile.employeeId],
    profile && profile.admissionNumber && ['Admission number', profile.admissionNumber],
    profile && profile.class && ['Class', `${profile.class.name} - ${profile.class.section}`],
    user.lastLogin && ['Last sign-in', formatDateTime(user.lastLogin)],
  ].filter(Boolean);

  const onSubmit = async (event) => {
    event.preventDefault();
    const name = form.name.trim();
    if (name.length < 2) {
      setErrors({ name: 'Enter your full name' });
      return;
    }
    setSaving(true);
    setErrors({});
    try {
      await updateProfile({ name, phone: form.phone.trim() });
      toast.success('Profile saved');
    } catch (err) {
      setErrors(err.fieldErrors && Object.keys(err.fieldErrors).length ? err.fieldErrors : { form: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <dl className="grid grid-cols-[8rem_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
        {identity.map(([term, value]) => (
          <div key={term} className="contents">
            <dt className="text-ink-muted">{term}</dt>
            <dd className="truncate font-medium">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="border-t border-rule pt-4">
        <Field id="name" label="Full name" error={errors.name}>
          <input id="name" className={cn('input', errors.name && 'input-error')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" />
        </Field>
      </div>
      <Field id="phone" label="Phone" error={errors.phone}>
        <input id="phone" className={cn('input', errors.phone && 'input-error')} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} autoComplete="tel" inputMode="tel" />
      </Field>

      {errors.form && <p role="alert" className="field-error">{errors.form}</p>}
      <button type="submit" className="btn btn-primary" disabled={saving}>
        {saving && <Spinner />}
        Save changes
      </button>
    </form>
  );
}

function PasswordForm() {
  const { changePassword } = useAuth();
  const empty = { currentPassword: '', newPassword: '', confirm: '' };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined, form: undefined }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    const problems = {};
    if (!form.currentPassword) problems.currentPassword = 'Enter your current password';
    if (form.newPassword.length < 6) problems.newPassword = 'Use at least 6 characters';
    else if (form.newPassword === form.currentPassword) problems.newPassword = 'Choose a password different from the current one';
    if (form.confirm !== form.newPassword) problems.confirm = 'The two passwords do not match';
    if (Object.keys(problems).length) {
      setErrors(problems);
      return;
    }

    setSaving(true);
    try {
      await changePassword(form.currentPassword, form.newPassword);
      toast.success('Password changed');
      setForm(empty);
      setErrors({});
    } catch (err) {
      // Wrong current password arrives as a 401 with a clear message and must not sign the user out
      setErrors({ form: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <Field id="currentPassword" label="Current password" error={errors.currentPassword}>
        <input id="currentPassword" type="password" autoComplete="current-password" className={cn('input', errors.currentPassword && 'input-error')} value={form.currentPassword} onChange={set('currentPassword')} />
      </Field>
      <Field id="newPassword" label="New password" error={errors.newPassword} hint="At least 6 characters.">
        <input id="newPassword" type="password" autoComplete="new-password" className={cn('input', errors.newPassword && 'input-error')} value={form.newPassword} onChange={set('newPassword')} />
      </Field>
      <Field id="confirm" label="Confirm new password" error={errors.confirm}>
        <input id="confirm" type="password" autoComplete="new-password" className={cn('input', errors.confirm && 'input-error')} value={form.confirm} onChange={set('confirm')} />
      </Field>

      {errors.form && <p role="alert" className="field-error">{errors.form}</p>}
      <button type="submit" className="btn btn-primary" disabled={saving}>
        {saving && <Spinner />}
        Change password
      </button>
    </form>
  );
}

export default function Profile() {
  return (
    <>
      <PageHeader title="My profile" description="Your details and sign-in password." />
      <div className="panel px-6">
        <Section title="Account" description="Your name and phone number appear in the school's records. Email and role are set by the school office.">
          <AccountForm />
        </Section>
        <Section title="Password" description="Changing your password signs you out of every other device.">
          <PasswordForm />
        </Section>
      </div>
    </>
  );
}
