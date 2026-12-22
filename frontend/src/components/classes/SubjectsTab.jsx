import { useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2 } from 'lucide-react';
import Select from '../common/Select.jsx';
import Spinner from '../common/Spinner.jsx';
import { classService } from '../../services/classService.js';

// Which subjects the class studies, and who teaches each one
export default function SubjectsTab({ cls, subjects, teachers, onSaved }) {
  const [rows, setRows] = useState(() => cls.subjects.map((s) => ({ subject: s.subject._id, teacher: s.teacher ? s.teacher._id : '' })));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const subjectOptions = (current) => subjects
    .filter((s) => s._id === current || !rows.some((r) => r.subject === s._id))
    .map((s) => ({ value: s._id, label: s.name }));
  const unused = subjects.filter((s) => !rows.some((r) => r.subject === s._id));
  const teacherOptions = teachers.map((t) => ({ value: t._id, label: t.fullName }));

  const update = (index, field, value) => {
    setError('');
    setRows((current) => current.map((row, i) => {
      if (i !== index) return row;
      if (field === 'subject') {
        // suggest a teacher who already teaches this subject
        const suggested = teachers.find((t) => t.subjects.some((s) => s._id === value));
        return { subject: value, teacher: row.teacher || (suggested ? suggested._id : '') };
      }
      return { ...row, [field]: value };
    }));
  };

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      await classService.setSubjects(cls._id, rows.map((r) => ({ subject: r.subject, teacher: r.teacher || undefined })));
      toast.success('Subjects saved');
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4">
      {subjects.length === 0 && <p className="mb-4 text-sm text-ink-muted">There are no active subjects yet. Add them on the Subjects page first.</p>}

      {rows.length === 0 ? (
        <p className="text-sm text-ink-muted">This class has no subjects yet.</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((row, index) => (
            <li key={row.subject || index} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2">
              <Select aria-label={`Subject ${index + 1}`} value={row.subject} onChange={(e) => update(index, 'subject', e.target.value)} options={subjectOptions(row.subject)} />
              <Select aria-label={`Teacher for subject ${index + 1}`} value={row.teacher} onChange={(e) => update(index, 'teacher', e.target.value)} options={teacherOptions} placeholder="No teacher yet" />
              <button type="button" className="btn btn-ghost btn-sm px-2 hover:bg-margin-50 hover:text-margin-700" onClick={() => setRows((c) => c.filter((_, i) => i !== index))} aria-label={`Remove subject ${index + 1}`}>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && <p role="alert" className="field-error mt-3">{error}</p>}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button type="button" className="btn btn-secondary btn-sm" disabled={unused.length === 0} onClick={() => setRows((c) => [...c, { subject: unused[0]._id, teacher: '' }])}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add subject
        </button>
        <button type="button" className="btn btn-primary" onClick={save} disabled={saving}>
          {saving && <Spinner />}
          Save subjects
        </button>
      </div>
    </div>
  );
}
