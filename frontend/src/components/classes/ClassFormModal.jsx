import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal.jsx';
import Field from '../common/Field.jsx';
import Select from '../common/Select.jsx';
import Spinner from '../common/Spinner.jsx';
import { classService } from '../../services/classService.js';
import { currentAcademicYear } from '../../utils/academicYear.js';
import { cn } from '../../utils/cn.js';

export default function ClassFormModal({ cls, teachers, onClose, onSaved }) {
  const isEdit = Boolean(cls);
  const [form, setForm] = useState({
    name: cls ? cls.name : '',
    section: cls ? cls.section : 'A',
    academicYear: cls ? cls.academicYear : currentAcademicYear(),
    capacity: cls ? String(cls.capacity) : '40',
    classTeacher: cls && cls.classTeacher ? cls.classTeacher._id : '',
    isActive: cls ? cls.isActive : true,
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    const problems = {};
    if (!form.name.trim()) problems.name = 'Enter the class name, for example Grade 5';
    if (!form.section.trim()) problems.section = 'Enter a section';
    if (!form.academicYear.trim()) problems.academicYear = 'Enter the academic year';
    if (!(Number(form.capacity) >= 1)) problems.capacity = 'Enter a capacity of at least 1';
    if (Object.keys(problems).length) {
      setErrors(problems);
      return;
    }

    const payload = {
      name: form.name.trim(),
      section: form.section.trim(),
      academicYear: form.academicYear.trim(),
      capacity: Number(form.capacity),
      classTeacher: form.classTeacher || (isEdit ? null : undefined),
      ...(isEdit ? { isActive: form.isActive } : {}),
    };
    setSaving(true);
    setFormError('');
    try {
      const result = isEdit ? await classService.update(cls._id, payload) : await classService.create(payload);
      toast.success(isEdit ? 'Class updated' : 'Class added');
      onSaved(result.data);
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setFormError(err.message);
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!saving}
      title={isEdit ? `Edit ${cls.name} - ${cls.section}` : 'Add a class'}
      description={isEdit ? undefined : 'After saving you can add its subjects and timetable.'}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="class-form" className="btn btn-primary" disabled={saving}>
            {saving && <Spinner />}
            {isEdit ? 'Save changes' : 'Add class'}
          </button>
        </>
      }
    >
      <form id="class-form" onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <div role="alert" className="rounded-md border border-margin-200 bg-margin-50 px-3 py-2.5 text-sm text-margin-700">{formError}</div>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Class name" htmlFor="class-name" error={errors.name}>
            <input id="class-name" className={cn('input', errors.name && 'input-error')} value={form.name} onChange={set('name')} placeholder="Grade 5" maxLength={50} />
          </Field>
          <Field label="Section" htmlFor="class-section" error={errors.section}>
            <input id="class-section" className={cn('input uppercase', errors.section && 'input-error')} value={form.section} onChange={set('section')} maxLength={10} />
          </Field>
          <Field label="Academic year" htmlFor="class-year" error={errors.academicYear}>
            <input id="class-year" className={cn('input', errors.academicYear && 'input-error')} value={form.academicYear} onChange={set('academicYear')} placeholder="2026-2027" />
          </Field>
          <Field label="Capacity" htmlFor="class-capacity" error={errors.capacity}>
            <input id="class-capacity" type="number" min="1" className={cn('input', errors.capacity && 'input-error')} value={form.capacity} onChange={set('capacity')} />
          </Field>
        </div>
        <Field label="Class teacher" htmlFor="class-teacher" optional>
          <Select id="class-teacher" value={form.classTeacher} onChange={set('classTeacher')} options={teachers.map((t) => ({ value: t._id, label: `${t.fullName} (${t.employeeId})` }))} placeholder="No class teacher yet" />
        </Field>
        {isEdit && (
          <label className="flex items-start gap-2.5 text-sm">
            <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-rule text-brand-600" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            <span>
              <span className="font-medium">Active</span>
              <span className="block text-[13px] text-ink-muted">Turn off at the end of the year. History stays, but the class disappears from attendance and billing.</span>
            </span>
          </label>
        )}
      </form>
    </Modal>
  );
}
