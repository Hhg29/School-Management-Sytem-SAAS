import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { GraduationCap } from 'lucide-react';
import EmptyState from '../common/EmptyState.jsx';
import ErrorState from '../common/ErrorState.jsx';
import LoadingBlock from '../common/LoadingBlock.jsx';
import Spinner from '../common/Spinner.jsx';
import StatusBadge from '../common/StatusBadge.jsx';
import useFetch from '../../hooks/useFetch.js';
import { resultService } from '../../services/resultService.js';
import { cn } from '../../utils/cn.js';

const keyOf = (studentId, subjectId) => `${studentId}:${subjectId}`;

export default function MarksEntry({ examId, onSaved }) {
  const sheet = useFetch(() => resultService.sheet(examId), [examId]);
  const [values, setValues] = useState({});
  const [baseline, setBaseline] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!sheet.data) return;
    const { exam, students } = sheet.data.data;
    const next = {};
    students.forEach((row) => exam.subjects.forEach((cfg) => {
      const saved = row.marks[cfg.subject._id];
      next[keyOf(row.student._id, cfg.subject._id)] = saved === undefined ? '' : String(saved);
    }));
    setValues(next);
    setBaseline(next);
  }, [sheet.data]);

  const info = sheet.data && sheet.data.data;
  const editable = useMemo(() => new Set(info ? info.editableSubjects : []), [info]);
  const totals = useMemo(() => Object.fromEntries((info ? info.exam.subjects : []).map((c) => [c.subject._id, c.totalMarks])), [info]);

  const isInvalid = (studentId, subjectId) => {
    const value = values[keyOf(studentId, subjectId)];
    if (value === '' || value === undefined) return false;
    const n = Number(value);
    return Number.isNaN(n) || n < 0 || n > totals[subjectId];
  };

  const changed = info
    ? info.students.flatMap((row) => info.exam.subjects
      .filter((cfg) => editable.has(cfg.subject._id) && values[keyOf(row.student._id, cfg.subject._id)] !== baseline[keyOf(row.student._id, cfg.subject._id)])
      .map((cfg) => ({ student: row.student._id, subject: cfg.subject._id })))
    : [];
  const hasInvalid = changed.some((c) => isInvalid(c.student, c.subject));
  const clearedSaved = changed.some((c) => values[keyOf(c.student, c.subject)] === '' && baseline[keyOf(c.student, c.subject)] !== '');

  const save = async () => {
    const byStudent = new Map();
    changed.forEach((c) => {
      const value = values[keyOf(c.student, c.subject)];
      if (value === '') return;
      if (!byStudent.has(c.student)) byStudent.set(c.student, []);
      byStudent.get(c.student).push({ subject: c.subject, obtainedMarks: Number(value) });
    });
    const entries = [...byStudent].map(([student, marks]) => ({ student, marks }));
    setSaving(true);
    setError('');
    try {
      await resultService.save(examId, entries);
      toast.success(`Marks saved for ${entries.length} ${entries.length === 1 ? 'student' : 'students'}`);
      setBaseline(values);
      sheet.reload();
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!info && sheet.error) return <div className="p-4"><ErrorState error={sheet.error} onRetry={sheet.reload} /></div>;
  if (!info) return <LoadingBlock />;
  if (info.students.length === 0) return <EmptyState icon={GraduationCap} title="This class has no active students" description="Admit students to the class before entering marks." />;

  const readOnly = info.editableSubjects.length === 0;

  return (
    <div>
      <div className="border-b border-rule px-4 py-3 text-sm text-ink-muted">
        {readOnly
          ? 'You do not teach any subject of this exam in this class, so the marks are read-only for you.'
          : 'Type each mark out of the total shown in the column heading. Columns you cannot edit belong to another teacher.'}
      </div>

      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 min-w-[11rem] bg-paper">Student</th>
              {info.exam.subjects.map((cfg) => (
                <th key={cfg.subject._id} scope="col" className="min-w-[7.5rem]">
                  {cfg.subject.name}
                  <span className="block font-normal text-ink-faint">out of {cfg.totalMarks}, pass {cfg.passingMarks}</span>
                </th>
              ))}
              <th scope="col" className="text-right">Saved %</th>
              <th scope="col">Result</th>
            </tr>
          </thead>
          <tbody>
            {info.students.map((row) => (
              <tr key={row.student._id}>
                <td className="sticky left-0 z-10 bg-white">
                  <span className="block font-medium">{row.student.fullName}</span>
                  <span className="block text-[13px] text-ink-muted">Roll {row.student.rollNumber || '-'}</span>
                </td>
                {info.exam.subjects.map((cfg) => {
                  const subjectId = cfg.subject._id;
                  const canEdit = editable.has(subjectId);
                  const bad = isInvalid(row.student._id, subjectId);
                  return (
                    <td key={subjectId}>
                      <input
                        type="number"
                        min="0"
                        max={cfg.totalMarks}
                        step="any"
                        inputMode="decimal"
                        className={cn('input w-24 py-1.5', bad && 'input-error', !canEdit && 'cursor-not-allowed')}
                        aria-label={`${row.student.fullName}, ${cfg.subject.name} marks`}
                        aria-invalid={bad}
                        title={canEdit ? undefined : 'You do not teach this subject in this class'}
                        disabled={!canEdit}
                        value={values[keyOf(row.student._id, subjectId)] ?? ''}
                        onChange={(e) => { setError(''); setValues((current) => ({ ...current, [keyOf(row.student._id, subjectId)]: e.target.value })); }}
                      />
                    </td>
                  );
                })}
                <td className="text-right tabular-nums">{row.percentage === null ? '-' : `${row.percentage}%`}</td>
                <td>{row.result ? <StatusBadge status={row.result} /> : <span className="text-ink-faint">-</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 rounded-b-lg border-t border-rule bg-white px-4 py-3">
        <p className={cn('text-sm', hasInvalid || clearedSaved || error ? 'text-margin-700' : 'text-ink-muted')} aria-live="polite" role={hasInvalid || error ? 'alert' : undefined}>
          {error
            || (hasInvalid ? 'A mark is higher than the total for its subject, or is not a number.'
              : clearedSaved ? 'A saved mark cannot be removed. Enter a number, or leave it as it was.'
                : changed.length ? `${changed.length} unsaved ${changed.length === 1 ? 'change' : 'changes'}.` : 'No changes to save.')}
        </p>
        <button type="button" className="btn btn-primary" onClick={save} disabled={saving || readOnly || changed.length === 0 || hasInvalid || clearedSaved}>
          {saving && <Spinner />}
          Save marks
        </button>
      </div>
    </div>
  );
}
