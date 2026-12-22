import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal.jsx';
import Field from '../common/Field.jsx';
import Select from '../common/Select.jsx';
import Spinner from '../common/Spinner.jsx';
import { announcementService } from '../../services/announcementService.js';
import { ANNOUNCEMENT_AUDIENCES, ANNOUNCEMENT_PRIORITIES } from '../../config/constants.js';
import { classOptions } from '../../utils/options.js';
import { cn } from '../../utils/cn.js';

export default function AnnouncementFormModal({ announcement, classes, onClose, onSaved }) {
  const isEdit = Boolean(announcement);
  const [form, setForm] = useState({
    title: announcement ? announcement.title : '',
    content: announcement ? announcement.content : '',
    audience: announcement ? announcement.audience : ['all'],
    class: announcement && announcement.class ? announcement.class._id : '',
    priority: announcement ? announcement.priority : 'normal',
    isPinned: announcement ? announcement.isPinned : false,
    expiresAt: announcement && announcement.expiresAt ? announcement.expiresAt.slice(0, 10) : '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };
  // "Everyone" excludes the specific groups, and the other way round
  const toggleAudience = (value) => {
    setErrors((current) => ({ ...current, audience: undefined }));
    setForm((current) => {
      if (value === 'all') return { ...current, audience: ['all'] };
      const without = current.audience.filter((a) => a !== 'all' && a !== value);
      return { ...current, audience: current.audience.includes(value) ? without : [...without, value] };
    });
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    const problems = {};
    if (!form.title.trim()) problems.title = 'Enter a title';
    if (!form.content.trim()) problems.content = 'Write the announcement';
    if (form.audience.length === 0) problems.audience = 'Choose who should see this';
    if (Object.keys(problems).length) {
      setErrors(problems);
      return;
    }

    const blank = isEdit ? null : undefined;
    const payload = {
      title: form.title.trim(),
      content: form.content.trim(),
      audience: form.audience,
      class: form.class || blank,
      priority: form.priority,
      isPinned: form.isPinned,
      expiresAt: form.expiresAt ? `${form.expiresAt}T23:59:59.000Z` : blank, // visible through the whole chosen day
    };
    setSaving(true);
    setFormError('');
    try {
      if (isEdit) await announcementService.update(announcement._id, payload);
      else await announcementService.create(payload);
      toast.success(isEdit ? 'Announcement updated' : 'Announcement posted');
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
      size="lg"
      title={isEdit ? 'Edit announcement' : 'New announcement'}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="announcement-form" className="btn btn-primary" disabled={saving}>
            {saving && <Spinner />}
            {isEdit ? 'Save changes' : 'Post announcement'}
          </button>
        </>
      }
    >
      <form id="announcement-form" onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <div role="alert" className="rounded-md border border-margin-200 bg-margin-50 px-3 py-2.5 text-sm text-margin-700">{formError}</div>}

        <Field label="Title" htmlFor="ann-title" error={errors.title}>
          <input id="ann-title" className={cn('input', errors.title && 'input-error')} value={form.title} onChange={set('title')} maxLength={150} />
        </Field>
        <Field label="Message" htmlFor="ann-content" error={errors.content}>
          <textarea id="ann-content" className={cn('input min-h-32', errors.content && 'input-error')} value={form.content} onChange={set('content')} maxLength={3000} />
        </Field>

        <fieldset>
          <legend className="label">Who should see it</legend>
          <div className="flex flex-wrap gap-2">
            {ANNOUNCEMENT_AUDIENCES.map((option) => (
              <label key={option.value} className="flex items-center gap-2.5 rounded-md border border-rule px-3 py-2 text-sm">
                <input type="checkbox" className="h-4 w-4 rounded border-rule text-brand-600" checked={form.audience.includes(option.value)} onChange={() => toggleAudience(option.value)} />
                {option.label}
              </label>
            ))}
          </div>
          {errors.audience && <p className="field-error">{errors.audience}</p>}
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Only for one class" htmlFor="ann-class" optional>
            <Select id="ann-class" value={form.class} onChange={set('class')} options={classOptions(classes)} placeholder="All classes" />
          </Field>
          <Field label="Priority" htmlFor="ann-priority">
            <Select id="ann-priority" value={form.priority} onChange={set('priority')} options={ANNOUNCEMENT_PRIORITIES} />
          </Field>
          <Field label="Hide after" htmlFor="ann-expires" optional>
            <input id="ann-expires" type="date" className="input" value={form.expiresAt} onChange={set('expiresAt')} />
          </Field>
        </div>

        <label className="flex items-start gap-2.5 text-sm">
          <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-rule text-brand-600" checked={form.isPinned} onChange={(e) => setForm({ ...form, isPinned: e.target.checked })} />
          <span>
            <span className="font-medium">Pin to the top</span>
            <span className="block text-[13px] text-ink-muted">Pinned announcements are listed first.</span>
          </span>
        </label>
      </form>
    </Modal>
  );
}
