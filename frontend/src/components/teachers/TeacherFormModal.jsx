import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal.jsx';
import Field from '../common/Field.jsx';
import Select from '../common/Select.jsx';
import Spinner from '../common/Spinner.jsx';
import { teacherService } from '../../services/teacherService.js';
import { GENDERS, TEACHER_STATUSES } from '../../config/constants.js';
import { toInputDate } from '../../utils/format.js';
import { cn } from '../../utils/cn.js';

const dateValue = (value) => (value ? value.slice(0, 10) : '');

const initialForm = (t) => ({
  employeeId: t ? t.employeeId : '',
  firstName: t ? t.firstName : '',
  lastName: t ? t.lastName : '',
  gender: t ? t.gender : '',
  phone: t ? t.phone : '',
  email: t ? t.email || '' : '',
  dateOfBirth: t ? dateValue(t.dateOfBirth) : '',
  qualification: t ? t.qualification || '' : '',
  specialization: t ? t.specialization || '' : '',
  experienceYears: t ? String(t.experienceYears ?? 0) : '0',
  joiningDate: t ? dateValue(t.joiningDate) : toInputDate(),
  salary: t && t.salary != null ? String(t.salary) : '',
  status: t ? t.status : 'active',
  subjects: t ? t.subjects.map((s) => s._id) : [],
  account: { enabled: false, email: '', password: '' },
});

export default function TeacherFormModal({ teacher, subjects, onClose, onSaved }) {
  const isEdit = Boolean(teacher);
  const hasLogin = isEdit && Boolean(teacher.user);
  const [form, setForm] = useState(() => initialForm(teacher));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };
  const setAccount = (field) => (event) => {
    setForm((current) => ({ ...current, account: { ...current.account, [field]: event.target.value } }));
    setErrors((current) => ({ ...current, [`account.${field}`]: undefined }));
  };
  const toggleSubject = (id) =>
    setForm((current) => ({ ...current, subjects: current.subjects.includes(id) ? current.subjects.filter((s) => s !== id) : [...current.subjects, id] }));

  const onSubmit = async (event) => {
    event.preventDefault();
    const needsAccount = form.account.enabled && !hasLogin;
    const problems = {};
    if (!form.employeeId.trim()) problems.employeeId = 'Enter the employee ID';
    if (!form.firstName.trim()) problems.firstName = 'Enter the first name';
    if (!form.lastName.trim()) problems.lastName = 'Enter the last name';
    if (!form.gender) problems.gender = 'Choose a gender';
    if (!form.phone.trim()) problems.phone = 'Enter a phone number';
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) problems.email = 'Enter a valid email address';
    if (!(Number(form.experienceYears) >= 0)) problems.experienceYears = 'Enter 0 or more';
    if (form.salary !== '' && !(Number(form.salary) >= 0)) problems.salary = 'Enter 0 or more';
    if (needsAccount) {
      if (!/^\S+@\S+\.\S+$/.test(form.account.email.trim())) problems['account.email'] = 'Enter a valid email address';
      if (form.account.password.length < 6) problems['account.password'] = 'Use at least 6 characters';
    }
    if (Object.keys(problems).length) {
      setErrors(problems);
      setFormError('Fix the highlighted fields and save again.');
      return;
    }

    const blank = isEdit ? null : undefined; // an emptied optional field is cleared on edit, omitted on create
    const payload = {
      employeeId: form.employeeId.trim(),
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      gender: form.gender,
      phone: form.phone.trim(),
      email: form.email.trim() || blank,
      dateOfBirth: form.dateOfBirth || blank,
      qualification: form.qualification.trim(),
      specialization: form.specialization.trim(),
      experienceYears: Number(form.experienceYears) || 0,
      joiningDate: form.joiningDate || undefined,
      salary: form.salary === '' ? blank : Number(form.salary),
      status: form.status,
      subjects: form.subjects,
    };
    if (needsAccount) payload.account = { email: form.account.email.trim(), password: form.account.password };

    setSaving(true);
    setFormError('');
    try {
      if (isEdit) await teacherService.update(teacher._id, payload);
      else await teacherService.create(payload);
      toast.success(isEdit ? 'Teacher updated' : 'Teacher added');
      onSaved();
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setFormError(err.message);
      setSaving(false);
    }
  };

  const e = errors;
  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!saving}
      size="lg"
      title={isEdit ? `Edit ${teacher.fullName}` : 'Add a teacher'}
      description={isEdit ? undefined : 'Subjects and classes can be assigned after saving, from the Classes page.'}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="teacher-form" className="btn btn-primary" disabled={saving}>
            {saving && <Spinner />}
            {isEdit ? 'Save changes' : 'Add teacher'}
          </button>
        </>
      }
    >
      <form id="teacher-form" onSubmit={onSubmit} noValidate className="space-y-8">
        {formError && <div role="alert" className="rounded-md border border-margin-200 bg-margin-50 px-3 py-2.5 text-sm text-margin-700">{formError}</div>}

        <fieldset>
          <legend className="mb-3 font-display text-base font-semibold">Personal details</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Employee ID" htmlFor="employeeId" error={e.employeeId}>
              <input id="employeeId" className={cn('input', e.employeeId && 'input-error')} value={form.employeeId} onChange={set('employeeId')} autoComplete="off" />
            </Field>
            <Field label="Status" htmlFor="teacherStatus">
              <Select id="teacherStatus" value={form.status} onChange={set('status')} options={TEACHER_STATUSES} />
            </Field>
            <Field label="First name" htmlFor="firstName" error={e.firstName}>
              <input id="firstName" className={cn('input', e.firstName && 'input-error')} value={form.firstName} onChange={set('firstName')} />
            </Field>
            <Field label="Last name" htmlFor="lastName" error={e.lastName}>
              <input id="lastName" className={cn('input', e.lastName && 'input-error')} value={form.lastName} onChange={set('lastName')} />
            </Field>
            <Field label="Gender" htmlFor="gender" error={e.gender}>
              <Select id="gender" value={form.gender} onChange={set('gender')} options={GENDERS} placeholder="Choose" error={e.gender} />
            </Field>
            <Field label="Date of birth" htmlFor="dateOfBirth" optional>
              <input id="dateOfBirth" type="date" className="input" value={form.dateOfBirth} onChange={set('dateOfBirth')} max={toInputDate()} />
            </Field>
            <Field label="Phone" htmlFor="phone" error={e.phone}>
              <input id="phone" type="tel" className={cn('input', e.phone && 'input-error')} value={form.phone} onChange={set('phone')} />
            </Field>
            <Field label="Email" htmlFor="email" optional error={e.email}>
              <input id="email" type="email" className={cn('input', e.email && 'input-error')} value={form.email} onChange={set('email')} />
            </Field>
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-3 font-display text-base font-semibold">Work</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Qualification" htmlFor="qualification" optional>
              <input id="qualification" className="input" value={form.qualification} onChange={set('qualification')} />
            </Field>
            <Field label="Specialization" htmlFor="specialization" optional>
              <input id="specialization" className="input" value={form.specialization} onChange={set('specialization')} />
            </Field>
            <Field label="Years of experience" htmlFor="experienceYears" error={e.experienceYears}>
              <input id="experienceYears" type="number" min="0" step="any" className={cn('input', e.experienceYears && 'input-error')} value={form.experienceYears} onChange={set('experienceYears')} />
            </Field>
            <Field label="Joining date" htmlFor="joiningDate" optional>
              <input id="joiningDate" type="date" className="input" value={form.joiningDate} onChange={set('joiningDate')} />
            </Field>
            <Field label="Monthly salary" htmlFor="salary" optional error={e.salary}>
              <input id="salary" type="number" min="0" step="any" className={cn('input', e.salary && 'input-error')} value={form.salary} onChange={set('salary')} />
            </Field>
          </div>
          <div className="mt-4">
            <p className="label">Subjects this teacher can teach</p>
            {subjects.length === 0 ? (
              <p className="text-sm text-ink-muted">Add subjects first, then choose them here.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-3">
                {subjects.map((subject) => (
                  <label key={subject._id} className="flex items-center gap-2.5 rounded-md border border-rule px-3 py-2 text-sm">
                    <input type="checkbox" className="h-4 w-4 rounded border-rule text-brand-600" checked={form.subjects.includes(subject._id)} onChange={() => toggleSubject(subject._id)} />
                    {subject.name}
                  </label>
                ))}
              </div>
            )}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-1 font-display text-base font-semibold">Login</legend>
          {hasLogin ? (
            <p className="text-sm text-ink-muted">Signs in with <span className="font-medium text-ink">{teacher.user.email}</span>.</p>
          ) : (
            <>
              <label className="mt-2 flex items-start gap-2.5 text-sm">
                <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-rule text-brand-600" checked={form.account.enabled} onChange={(ev) => setForm((c) => ({ ...c, account: { ...c.account, enabled: ev.target.checked } }))} />
                <span>
                  <span className="font-medium">Create a login for this teacher</span>
                  <span className="block text-[13px] text-ink-muted">They can then mark attendance and enter marks.</span>
                </span>
              </label>
              {form.account.enabled && (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field label="Login email" htmlFor="accountEmail" error={e['account.email']}>
                    <input id="accountEmail" type="email" className={cn('input', e['account.email'] && 'input-error')} value={form.account.email} onChange={setAccount('email')} autoComplete="off" />
                  </Field>
                  <Field label="Password" htmlFor="accountPassword" error={e['account.password']} hint="They can change it after signing in.">
                    <input id="accountPassword" type="password" className={cn('input', e['account.password'] && 'input-error')} value={form.account.password} onChange={setAccount('password')} autoComplete="new-password" />
                  </Field>
                </div>
              )}
            </>
          )}
        </fieldset>
      </form>
    </Modal>
  );
}
