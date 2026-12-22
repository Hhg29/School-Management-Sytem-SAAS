import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal.jsx';
import Field from '../common/Field.jsx';
import Select from '../common/Select.jsx';
import Spinner from '../common/Spinner.jsx';
import ItemsEditor, { cleanItems, validateItems } from './ItemsEditor.jsx';
import useFetch from '../../hooks/useFetch.js';
import { classService } from '../../services/classService.js';
import { feeService } from '../../services/feeService.js';
import { classOptions } from '../../utils/options.js';
import { toInputDate } from '../../utils/format.js';
import { cn } from '../../utils/cn.js';

// One-off invoice for a single student (for example a trip, a fine or a late admission)
export default function InvoiceModal({ classes, onClose, onCreated }) {
  const [classId, setClassId] = useState((classes[0] && classes[0]._id) || '');
  const [form, setForm] = useState({
    student: '',
    title: '',
    dueDate: toInputDate(new Date(Date.now() + 10 * 24 * 60 * 60 * 1000)),
    discount: '',
    fine: '',
  });
  const [items, setItems] = useState([{ title: '', amount: '' }]);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const students = useFetch(() => classService.students(classId), [classId], { enabled: Boolean(classId) });
  const studentList = (students.data && students.data.data) || [];

  // A new class means the previously chosen student no longer applies
  useEffect(() => {
    setForm((current) => ({ ...current, student: '' }));
  }, [classId]);

  const set = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    const problems = {};
    if (!form.student) problems.student = 'Choose a student';
    if (!form.title.trim()) problems.title = 'Enter what the invoice is for';
    if (!form.dueDate) problems.dueDate = 'Choose a due date';
    const itemsProblem = validateItems(items);
    if (itemsProblem) problems.items = itemsProblem;
    ['discount', 'fine'].forEach((field) => {
      if (form[field] !== '' && !(Number(form[field]) >= 0)) problems[field] = 'Enter 0 or more';
    });
    if (Object.keys(problems).length) {
      setErrors(problems);
      return;
    }

    const due = new Date(form.dueDate);
    setSaving(true);
    setError('');
    try {
      await feeService.create({
        student: form.student,
        title: form.title.trim(),
        dueDate: form.dueDate,
        items: cleanItems(items),
        discount: form.discount === '' ? 0 : Number(form.discount),
        fine: form.fine === '' ? 0 : Number(form.fine),
        feeMonth: due.getMonth() + 1,
        feeYear: due.getFullYear(),
      });
      toast.success('Invoice created');
      onCreated();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!saving}
      size="lg"
      title="New invoice"
      description="A one-off invoice for a single student."
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="invoice-form" className="btn btn-primary" disabled={saving}>
            {saving && <Spinner />}
            Create invoice
          </button>
        </>
      }
    >
      <form id="invoice-form" onSubmit={onSubmit} noValidate className="space-y-4">
        {error && <div role="alert" className="rounded-md border border-margin-200 bg-margin-50 px-3 py-2.5 text-sm text-margin-700">{error}</div>}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Class" htmlFor="inv-class">
            <Select id="inv-class" value={classId} onChange={(e) => setClassId(e.target.value)} options={classOptions(classes)} />
          </Field>
          <Field label="Student" htmlFor="inv-student" error={errors.student}>
            <Select
              id="inv-student"
              value={form.student}
              onChange={set('student')}
              options={studentList.map((s) => ({ value: s._id, label: `${s.fullName} (${s.admissionNumber})` }))}
              placeholder={students.loading ? 'Loading students' : 'Choose a student'}
              error={errors.student}
            />
          </Field>
          <Field label="Invoice title" htmlFor="inv-title" error={errors.title}>
            <input id="inv-title" className={cn('input', errors.title && 'input-error')} value={form.title} onChange={set('title')} placeholder="e.g. Science trip" maxLength={150} />
          </Field>
          <Field label="Due date" htmlFor="inv-due" error={errors.dueDate}>
            <input id="inv-due" type="date" className={cn('input', errors.dueDate && 'input-error')} value={form.dueDate} onChange={set('dueDate')} />
          </Field>
        </div>

        <div>
          <p className="label">Items</p>
          <ItemsEditor items={items} onChange={(next) => { setItems(next); setErrors((c) => ({ ...c, items: undefined })); }} error={errors.items} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Discount" htmlFor="inv-discount" optional error={errors.discount}>
            <input id="inv-discount" type="number" min="0" step="any" className={cn('input', errors.discount && 'input-error')} value={form.discount} onChange={set('discount')} />
          </Field>
          <Field label="Fine" htmlFor="inv-fine" optional error={errors.fine}>
            <input id="inv-fine" type="number" min="0" step="any" className={cn('input', errors.fine && 'input-error')} value={form.fine} onChange={set('fine')} />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
