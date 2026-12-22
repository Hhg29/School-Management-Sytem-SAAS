import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal.jsx';
import Field from '../common/Field.jsx';
import Select from '../common/Select.jsx';
import Spinner from '../common/Spinner.jsx';
import useFetch from '../../hooks/useFetch.js';
import { classService } from '../../services/classService.js';
import { examService } from '../../services/examService.js';
import { EXAM_TYPES } from '../../config/constants.js';
import { classOptions } from '../../utils/options.js';
import { cn } from '../../utils/cn.js';

const dateValue = (value) => (value ? value.slice(0, 10) : '');

export default function ExamFormModal({ exam, classes, onClose, onSaved }) {
  const isEdit = Boolean(exam);
  const [form, setForm] = useState({
    name: exam ? exam.name : '',
    examType: exam ? exam.examType : 'mid_term',
    class: exam ? exam.class._id : '',
    startDate: exam ? dateValue(exam.startDate) : '',
    endDate: exam ? dateValue(exam.endDate) : '',
  });
  const [config, setConfig] = useState({}); // subjectId -> { checked, total, passing }
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const classData = useFetch(() => classService.get(form.class), [form.class], { enabled: Boolean(form.class) });
  const classSubjects = classData.data ? classData.data.data.subjects.map((s) => s.subject) : [];

  // Offer the chosen class's subjects: all ticked with 100/33 for a new exam, the saved values when editing
  useEffect(() => {
    if (!classData.data) return;
    const saved = new Map(isEdit ? exam.subjects.map((s) => [s.subject._id, s]) : []);
    setConfig(Object.fromEntries(classData.data.data.subjects.map(({ subject }) => {
      const existing = saved.get(subject._id);
      return [subject._id, existing
        ? { checked: true, total: String(existing.totalMarks), passing: String(existing.passingMarks) }
        : { checked: !isEdit, total: '100', passing: '33' }];
    })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classData.data]);

  const set = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };
  const setSubject = (id, field, value) => {
    setConfig((current) => ({ ...current, [id]: { ...current[id], [field]: value } }));
    setErrors((current) => ({ ...current, subjects: undefined }));
  };

  const chosen = classSubjects.filter((s) => config[s._id] && config[s._id].checked);

  const onSubmit = async (event) => {
    event.preventDefault();
    const problems = {};
    if (!form.name.trim()) problems.name = 'Enter the exam name, for example Mid-Term 2026';
    if (!form.class) problems.class = 'Choose a class';
    if (form.startDate && form.endDate && form.endDate < form.startDate) problems.endDate = 'The end date cannot be before the start date';
    if (chosen.length === 0) problems.subjects = 'Choose at least one subject';
    for (const s of chosen) {
      const { total, passing } = config[s._id];
      if (!(Number(total) >= 1)) problems.subjects = `Enter total marks of at least 1 for ${s.name}`;
      else if (!(Number(passing) >= 0) || Number(passing) > Number(total)) problems.subjects = `Passing marks for ${s.name} must be between 0 and ${total}`;
    }
    if (Object.keys(problems).length) {
      setErrors(problems);
      return;
    }

    const subjects = chosen.map((s) => ({ subject: s._id, totalMarks: Number(config[s._id].total), passingMarks: Number(config[s._id].passing) }));
    const blank = isEdit ? null : undefined;
    const payload = {
      name: form.name.trim(),
      examType: form.examType,
      startDate: form.startDate || blank,
      endDate: form.endDate || blank,
    };
    if (!isEdit) {
      payload.class = form.class;
      payload.subjects = subjects;
    } else {
      // Subjects are locked once marks exist, so only send them when they actually changed
      const before = JSON.stringify(exam.subjects.map((s) => [s.subject._id, s.totalMarks, s.passingMarks]).sort());
      const after = JSON.stringify(subjects.map((s) => [s.subject, s.totalMarks, s.passingMarks]).sort());
      if (before !== after) payload.subjects = subjects;
    }

    setSaving(true);
    setFormError('');
    try {
      if (isEdit) await examService.update(exam._id, payload);
      else await examService.create(payload);
      toast.success(isEdit ? 'Exam updated' : 'Exam created');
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
      title={isEdit ? `Edit ${exam.name}` : 'Create an exam'}
      description={isEdit ? 'The class cannot be changed. Subjects and marks are locked once marks are entered.' : 'Choose the class, then the subjects it will be tested on.'}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="exam-form" className="btn btn-primary" disabled={saving}>
            {saving && <Spinner />}
            {isEdit ? 'Save changes' : 'Create exam'}
          </button>
        </>
      }
    >
      <form id="exam-form" onSubmit={onSubmit} noValidate className="space-y-5">
        {formError && <div role="alert" className="rounded-md border border-margin-200 bg-margin-50 px-3 py-2.5 text-sm text-margin-700">{formError}</div>}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Exam name" htmlFor="exam-name" error={errors.name}>
            <input id="exam-name" className={cn('input', errors.name && 'input-error')} value={form.name} onChange={set('name')} maxLength={100} />
          </Field>
          <Field label="Type" htmlFor="exam-type">
            <Select id="exam-type" value={form.examType} onChange={set('examType')} options={EXAM_TYPES} />
          </Field>
          <Field label="Class" htmlFor="exam-class" error={errors.class}>
            <Select id="exam-class" value={form.class} onChange={set('class')} options={classOptions(classes)} placeholder="Choose a class" disabled={isEdit} error={errors.class} />
          </Field>
          <span className="hidden sm:block" />
          <Field label="Start date" htmlFor="exam-start" optional>
            <input id="exam-start" type="date" className="input" value={form.startDate} onChange={set('startDate')} />
          </Field>
          <Field label="End date" htmlFor="exam-end" optional error={errors.endDate}>
            <input id="exam-end" type="date" className={cn('input', errors.endDate && 'input-error')} value={form.endDate} onChange={set('endDate')} />
          </Field>
        </div>

        <fieldset>
          <legend className="label">Subjects and marks</legend>
          {!form.class ? (
            <p className="text-sm text-ink-muted">Choose a class to see its subjects.</p>
          ) : !classData.data ? (
            <p className="text-sm text-ink-muted">Loading subjects</p>
          ) : classSubjects.length === 0 ? (
            <p className="text-sm text-margin-700">This class has no subjects yet. Add them from Classes, then create the exam.</p>
          ) : (
            <div className="overflow-hidden rounded-lg border border-rule">
              <table className="table">
                <thead><tr><th scope="col">Subject</th><th scope="col" className="w-28">Total marks</th><th scope="col" className="w-28">Passing marks</th></tr></thead>
                <tbody>
                  {classSubjects.map((s) => {
                    const c = config[s._id] || { checked: false, total: '100', passing: '33' };
                    return (
                      <tr key={s._id}>
                        <td>
                          <label className="flex items-center gap-2.5">
                            <input type="checkbox" className="h-4 w-4 rounded border-rule text-brand-600" checked={c.checked} onChange={(e) => setSubject(s._id, 'checked', e.target.checked)} />
                            <span className="font-medium">{s.name}</span>
                          </label>
                        </td>
                        <td><input type="number" min="1" step="any" className="input py-1.5" aria-label={`${s.name} total marks`} value={c.total} disabled={!c.checked} onChange={(e) => setSubject(s._id, 'total', e.target.value)} /></td>
                        <td><input type="number" min="0" step="any" className="input py-1.5" aria-label={`${s.name} passing marks`} value={c.passing} disabled={!c.checked} onChange={(e) => setSubject(s._id, 'passing', e.target.value)} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {errors.subjects && <p className="field-error">{errors.subjects}</p>}
        </fieldset>
      </form>
    </Modal>
  );
}
