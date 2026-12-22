import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal.jsx';
import Field from '../common/Field.jsx';
import Spinner from '../common/Spinner.jsx';
import { subjectService } from '../../services/subjectService.js';
import { cn } from '../../utils/cn.js';

export default function SubjectFormModal({ subject, onClose, onSaved }) {
  const isEdit = Boolean(subject);
  const [form, setForm] = useState({
    name: subject ? subject.name : '',
    code: subject ? subject.code : '',
    description: subject ? subject.description || '' : '',
    isActive: subject ? subject.isActive : true,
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
    if (!form.name.trim()) problems.name = 'Enter the subject name';
    if (!form.code.trim()) problems.code = 'Enter a short code, for example MAT';
    if (Object.keys(problems).length) {
      setErrors(problems);
      return;
    }

    setSaving(true);
    setFormError('');
    const payload = { name: form.name.trim(), code: form.code.trim().toUpperCase(), description: form.description.trim(), isActive: form.isActive };
    try {
      if (isEdit) await subjectService.update(subject._id, payload);
      else await subjectService.create(payload);
      toast.success(isEdit ? 'Subject updated' : 'Subject added');
      onSaved();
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
      size="sm"
      title={isEdit ? `Edit ${subject.name}` : 'Add a subject'}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="subject-form" className="btn btn-primary" disabled={saving}>
            {saving && <Spinner />}
            {isEdit ? 'Save changes' : 'Add subject'}
          </button>
        </>
      }
    >
      <form id="subject-form" onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <div role="alert" className="rounded-md border border-margin-200 bg-margin-50 px-3 py-2.5 text-sm text-margin-700">{formError}</div>}
        <Field label="Subject name" htmlFor="subject-name" error={errors.name}>
          <input id="subject-name" className={cn('input', errors.name && 'input-error')} value={form.name} onChange={set('name')} maxLength={100} />
        </Field>
        <Field label="Code" htmlFor="subject-code" error={errors.code} hint="A short unique code shown on timetables and reports.">
          <input id="subject-code" className={cn('input uppercase', errors.code && 'input-error')} value={form.code} onChange={set('code')} maxLength={20} />
        </Field>
        <Field label="Description" htmlFor="subject-description" optional>
          <textarea id="subject-description" className="input min-h-20" value={form.description} onChange={set('description')} maxLength={500} />
        </Field>
        {isEdit && (
          <label className="flex items-start gap-2.5 text-sm">
            <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-rule text-brand-600" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            <span>
              <span className="font-medium">Active</span>
              <span className="block text-[13px] text-ink-muted">Inactive subjects stay on old records but cannot be added to new classes.</span>
            </span>
          </label>
        )}
      </form>
    </Modal>
  );
}
