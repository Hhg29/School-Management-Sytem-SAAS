import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal.jsx';
import Field from '../common/Field.jsx';
import Select from '../common/Select.jsx';
import Spinner from '../common/Spinner.jsx';
import { feeService } from '../../services/feeService.js';
import { FEE_FREQUENCIES, MONTHS } from '../../config/constants.js';
import { classOptions } from '../../utils/options.js';
import { toInputDate } from '../../utils/format.js';
import { cn } from '../../utils/cn.js';

export default function GenerateFeesModal({ classes, onClose, onDone, onNeedStructure }) {
  const now = new Date();
  const [form, setForm] = useState({
    classId: (classes[0] && classes[0]._id) || '',
    month: String(now.getMonth() + 1),
    year: String(now.getFullYear()),
    dueDate: toInputDate(new Date(Date.now() + 10 * 24 * 60 * 60 * 1000)),
    title: '',
    discount: '',
  });
  const [frequencies, setFrequencies] = useState(['monthly']);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const set = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };
  const toggle = (value) => setFrequencies((current) => (current.includes(value) ? current.filter((v) => v !== value) : [...current, value]));
  const defaultTitle = `Fee - ${MONTHS[Number(form.month) - 1].label} ${form.year}`;

  const onSubmit = async (event) => {
    event.preventDefault();
    const problems = {};
    if (!form.classId) problems.classId = 'Choose a class';
    if (!/^\d{4}$/.test(form.year)) problems.year = 'Enter a 4-digit year';
    if (!form.dueDate) problems.dueDate = 'Choose a due date';
    if (form.discount !== '' && !(Number(form.discount) >= 0)) problems.discount = 'Enter 0 or more';
    if (!frequencies.length) problems.frequencies = 'Choose at least one kind of fee';
    if (Object.keys(problems).length) {
      setErrors(problems);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const result = await feeService.generate({
        classId: form.classId,
        month: Number(form.month),
        year: Number(form.year),
        dueDate: form.dueDate,
        title: form.title.trim() || undefined,
        discount: form.discount === '' ? undefined : Number(form.discount),
        includeFrequencies: frequencies,
      });
      toast.success(result.message);
      onDone();
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!saving}
      title="Generate invoices"
      description="Creates one invoice for every active student of the class. Students who already have it are skipped."
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="generate-form" className="btn btn-primary" disabled={saving}>
            {saving && <Spinner />}
            Generate invoices
          </button>
        </>
      }
    >
      <form id="generate-form" onSubmit={onSubmit} noValidate className="space-y-4">
        {error && (
          <div role="alert" className="rounded-md border border-margin-200 bg-margin-50 px-3 py-2.5 text-sm text-margin-700">
            <p>{error.message}</p>
            {error.status === 404 && (
              <button type="button" className="mt-2 font-semibold underline" onClick={() => onNeedStructure(form.classId)}>Set up the fee structure</button>
            )}
          </div>
        )}

        <Field label="Class" htmlFor="gen-class" error={errors.classId}>
          <Select id="gen-class" value={form.classId} onChange={set('classId')} options={classOptions(classes)} placeholder="Choose a class" error={errors.classId} />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Month" htmlFor="gen-month">
            <Select id="gen-month" value={form.month} onChange={set('month')} options={MONTHS} />
          </Field>
          <Field label="Year" htmlFor="gen-year" error={errors.year}>
            <input id="gen-year" className={cn('input', errors.year && 'input-error')} inputMode="numeric" value={form.year} onChange={set('year')} maxLength={4} />
          </Field>
          <Field label="Due date" htmlFor="gen-due" error={errors.dueDate}>
            <input id="gen-due" type="date" className={cn('input', errors.dueDate && 'input-error')} value={form.dueDate} onChange={set('dueDate')} />
          </Field>
          <Field label="Discount per student" htmlFor="gen-discount" optional error={errors.discount}>
            <input id="gen-discount" type="number" min="0" step="any" className={cn('input', errors.discount && 'input-error')} value={form.discount} onChange={set('discount')} />
          </Field>
        </div>

        <Field label="Invoice title" htmlFor="gen-title" optional hint={`Leave empty to use "${defaultTitle}".`}>
          <input id="gen-title" className="input" value={form.title} onChange={set('title')} placeholder={defaultTitle} maxLength={150} />
        </Field>

        <fieldset>
          <legend className="label">Include these fees</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {FEE_FREQUENCIES.map((option) => (
              <label key={option.value} className="flex items-center gap-2.5 rounded-md border border-rule px-3 py-2 text-sm">
                <input type="checkbox" className="h-4 w-4 rounded border-rule text-brand-600" checked={frequencies.includes(option.value)} onChange={() => toggle(option.value)} />
                {option.label}
              </label>
            ))}
          </div>
          {errors.frequencies && <p className="field-error">{errors.frequencies}</p>}
        </fieldset>
      </form>
    </Modal>
  );
}
