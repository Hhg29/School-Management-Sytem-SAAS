import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal.jsx';
import Field from '../common/Field.jsx';
import Select from '../common/Select.jsx';
import Spinner from '../common/Spinner.jsx';
import { studentService } from '../../services/studentService.js';
import { BLOOD_GROUPS, GENDERS, GUARDIAN_RELATIONS, STUDENT_STATUSES } from '../../config/constants.js';
import { classOptions } from '../../utils/options.js';
import { toInputDate } from '../../utils/format.js';
import { cn } from '../../utils/cn.js';

const emptyForm = () => ({
  admissionNumber: '', rollNumber: '', firstName: '', lastName: '', gender: '', dateOfBirth: '', bloodGroup: '',
  class: '', admissionDate: toInputDate(), status: 'active',
  guardian: { name: '', relation: 'father', phone: '', alternatePhone: '', email: '', occupation: '' },
  address: { street: '', city: '', state: '', postalCode: '' },
  account: { enabled: false, email: '', password: '' },
});

const fromStudent = (s) => ({
  admissionNumber: s.admissionNumber || '',
  rollNumber: s.rollNumber || '',
  firstName: s.firstName || '',
  lastName: s.lastName || '',
  gender: s.gender || '',
  dateOfBirth: s.dateOfBirth ? s.dateOfBirth.slice(0, 10) : '',
  bloodGroup: s.bloodGroup || '',
  class: (s.class && s.class._id) || s.class || '',
  admissionDate: s.admissionDate ? s.admissionDate.slice(0, 10) : '',
  status: s.status || 'active',
  guardian: { ...emptyForm().guardian, ...(s.guardian || {}) },
  address: { ...emptyForm().address, ...(s.address || {}) },
  account: { enabled: false, email: '', password: '' },
});

const randomPassword = () => {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return [...bytes].map((b) => chars[b % chars.length]).join('');
};

function validate(form, needsAccountFields) {
  const e = {};
  if (!form.admissionNumber.trim()) e.admissionNumber = 'Enter the admission number';
  if (!form.firstName.trim()) e.firstName = 'Enter the first name';
  if (!form.lastName.trim()) e.lastName = 'Enter the last name';
  if (!form.gender) e.gender = 'Choose a gender';
  if (!form.dateOfBirth) e.dateOfBirth = 'Enter the date of birth';
  if (!form.class) e.class = 'Choose a class';
  if (!form.guardian.name.trim()) e['guardian.name'] = 'Enter the guardian\'s name';
  if (!form.guardian.phone.trim()) e['guardian.phone'] = 'Enter the guardian\'s phone number';
  if (form.guardian.email.trim() && !/^\S+@\S+\.\S+$/.test(form.guardian.email.trim())) e['guardian.email'] = 'Enter a valid email address';
  if (needsAccountFields) {
    if (!/^\S+@\S+\.\S+$/.test(form.account.email.trim())) e['account.email'] = 'Enter a valid email address';
    if (form.account.password.length < 6) e['account.password'] = 'Use at least 6 characters';
  }
  return e;
}

export default function StudentFormModal({ student, classes, onClose, onSaved }) {
  const isEdit = Boolean(student);
  const hasLogin = isEdit && Boolean(student.user);
  const [form, setForm] = useState(() => (student ? fromStudent(student) : emptyForm()));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const clearError = (key) => setErrors((current) => ({ ...current, [key]: undefined }));
  const set = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    clearError(field);
  };
  const setIn = (group, field) => (event) => {
    setForm((current) => ({ ...current, [group]: { ...current[group], [field]: event.target.value } }));
    clearError(`${group}.${field}`);
  };

  const err = (key) => errors[key];
  const cls = (key) => err(key) && 'input-error';

  const onSubmit = async (event) => {
    event.preventDefault();
    const needsAccountFields = form.account.enabled && !hasLogin;
    const problems = validate(form, needsAccountFields);
    if (Object.keys(problems).length) {
      setErrors(problems);
      setFormError('Fix the highlighted fields and save again.');
      return;
    }

    const blank = isEdit ? null : undefined; // an emptied optional field is cleared on edit, omitted on create
    const opt = (value) => (value.trim() === '' ? blank : value.trim());

    const payload = {
      admissionNumber: form.admissionNumber.trim(),
      rollNumber: opt(form.rollNumber),
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      gender: form.gender,
      dateOfBirth: form.dateOfBirth,
      bloodGroup: form.bloodGroup || blank,
      class: form.class,
      admissionDate: form.admissionDate || undefined,
      status: form.status,
      guardian: Object.fromEntries(Object.entries(form.guardian).map(([k, v]) => [k, v.trim()])),
      address: Object.fromEntries(Object.entries(form.address).map(([k, v]) => [k, v.trim()])),
    };
    if (needsAccountFields) payload.account = { email: form.account.email.trim(), password: form.account.password };

    setSaving(true);
    setFormError('');
    try {
      const result = isEdit ? await studentService.update(student._id, payload) : await studentService.create(payload);
      toast.success(isEdit ? 'Student updated' : 'Student added');
      onSaved(result.data);
    } catch (e) {
      setErrors(e.fieldErrors || {});
      setFormError(e.message);
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!saving}
      size="lg"
      title={isEdit ? `Edit ${student.fullName}` : 'Add a student'}
      description={isEdit ? 'Changes are saved to the student record straight away.' : 'Fill in the details from the admission form.'}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="student-form" className="btn btn-primary" disabled={saving}>
            {saving && <Spinner />}
            {isEdit ? 'Save changes' : 'Add student'}
          </button>
        </>
      }
    >
      <form id="student-form" onSubmit={onSubmit} noValidate className="space-y-8">
        {formError && <div role="alert" className="rounded-md border border-margin-200 bg-margin-50 px-3 py-2.5 text-sm text-margin-700">{formError}</div>}

        <fieldset>
          <legend className="mb-3 font-display text-base font-semibold">Student</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Admission number" htmlFor="admissionNumber" error={err('admissionNumber')}>
              <input id="admissionNumber" className={cn('input', cls('admissionNumber'))} value={form.admissionNumber} onChange={set('admissionNumber')} autoComplete="off" />
            </Field>
            <Field label="Roll number" htmlFor="rollNumber" optional error={err('rollNumber')}>
              <input id="rollNumber" className={cn('input', cls('rollNumber'))} value={form.rollNumber} onChange={set('rollNumber')} autoComplete="off" />
            </Field>
            <Field label="First name" htmlFor="firstName" error={err('firstName')}>
              <input id="firstName" className={cn('input', cls('firstName'))} value={form.firstName} onChange={set('firstName')} />
            </Field>
            <Field label="Last name" htmlFor="lastName" error={err('lastName')}>
              <input id="lastName" className={cn('input', cls('lastName'))} value={form.lastName} onChange={set('lastName')} />
            </Field>
            <Field label="Gender" htmlFor="gender" error={err('gender')}>
              <Select id="gender" value={form.gender} onChange={set('gender')} options={GENDERS} placeholder="Choose" error={err('gender')} />
            </Field>
            <Field label="Date of birth" htmlFor="dateOfBirth" error={err('dateOfBirth')}>
              <input id="dateOfBirth" type="date" className={cn('input', cls('dateOfBirth'))} value={form.dateOfBirth} onChange={set('dateOfBirth')} max={toInputDate()} />
            </Field>
            <Field label="Class" htmlFor="class" error={err('class')}>
              <Select id="class" value={form.class} onChange={set('class')} options={classOptions(classes)} placeholder="Choose a class" error={err('class')} />
            </Field>
            <Field label="Blood group" htmlFor="bloodGroup" optional>
              <Select id="bloodGroup" value={form.bloodGroup} onChange={set('bloodGroup')} options={BLOOD_GROUPS} placeholder="Not recorded" />
            </Field>
            <Field label="Admission date" htmlFor="admissionDate" optional>
              <input id="admissionDate" type="date" className="input" value={form.admissionDate} onChange={set('admissionDate')} />
            </Field>
            <Field label="Status" htmlFor="status">
              <Select id="status" value={form.status} onChange={set('status')} options={STUDENT_STATUSES} />
            </Field>
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-3 font-display text-base font-semibold">Guardian</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Guardian name" htmlFor="guardianName" error={err('guardian.name')}>
              <input id="guardianName" className={cn('input', cls('guardian.name'))} value={form.guardian.name} onChange={setIn('guardian', 'name')} />
            </Field>
            <Field label="Relation" htmlFor="guardianRelation">
              <Select id="guardianRelation" value={form.guardian.relation} onChange={setIn('guardian', 'relation')} options={GUARDIAN_RELATIONS} />
            </Field>
            <Field label="Phone" htmlFor="guardianPhone" error={err('guardian.phone')}>
              <input id="guardianPhone" type="tel" className={cn('input', cls('guardian.phone'))} value={form.guardian.phone} onChange={setIn('guardian', 'phone')} />
            </Field>
            <Field label="Alternate phone" htmlFor="guardianAlt" optional>
              <input id="guardianAlt" type="tel" className="input" value={form.guardian.alternatePhone} onChange={setIn('guardian', 'alternatePhone')} />
            </Field>
            <Field label="Guardian email" htmlFor="guardianEmail" optional error={err('guardian.email')}>
              <input id="guardianEmail" type="email" className={cn('input', cls('guardian.email'))} value={form.guardian.email} onChange={setIn('guardian', 'email')} />
            </Field>
            <Field label="Occupation" htmlFor="guardianOccupation" optional>
              <input id="guardianOccupation" className="input" value={form.guardian.occupation} onChange={setIn('guardian', 'occupation')} />
            </Field>
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-3 font-display text-base font-semibold">Address</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Street" htmlFor="street" optional className="sm:col-span-2">
              <input id="street" className="input" value={form.address.street} onChange={setIn('address', 'street')} autoComplete="street-address" />
            </Field>
            <Field label="City" htmlFor="city" optional>
              <input id="city" className="input" value={form.address.city} onChange={setIn('address', 'city')} autoComplete="address-level2" />
            </Field>
            <Field label="Province or state" htmlFor="state" optional>
              <input id="state" className="input" value={form.address.state} onChange={setIn('address', 'state')} autoComplete="address-level1" />
            </Field>
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-1 font-display text-base font-semibold">Portal login</legend>
          {hasLogin ? (
            <p className="text-sm text-ink-muted">Signs in with <span className="font-medium text-ink">{student.user.email}</span>. Use the Users tools to reset the password.</p>
          ) : (
            <>
              <label className="mt-2 flex items-start gap-2.5 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-rule text-brand-600"
                  checked={form.account.enabled}
                  onChange={(e) => setForm((c) => ({ ...c, account: { ...c.account, enabled: e.target.checked } }))}
                />
                <span>
                  <span className="font-medium">Create a login for the student or parent</span>
                  <span className="block text-[13px] text-ink-muted">They can then see attendance, results and fees.</span>
                </span>
              </label>
              {form.account.enabled && (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field label="Login email" htmlFor="accountEmail" error={err('account.email')}>
                    <input id="accountEmail" type="email" className={cn('input', cls('account.email'))} value={form.account.email} onChange={setIn('account', 'email')} autoComplete="off" />
                  </Field>
                  <Field label="Password" htmlFor="accountPassword" error={err('account.password')} hint="Share it with the family. They can change it after signing in.">
                    <div className="flex gap-2">
                      <input id="accountPassword" type={showPassword ? 'text' : 'password'} className={cn('input', cls('account.password'))} value={form.account.password} onChange={setIn('account', 'password')} autoComplete="new-password" />
                      <button
                        type="button"
                        className="btn btn-secondary shrink-0"
                        onClick={() => {
                          setForm((c) => ({ ...c, account: { ...c.account, password: randomPassword() } }));
                          setShowPassword(true);
                          clearError('account.password');
                        }}
                      >
                        Generate
                      </button>
                    </div>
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
