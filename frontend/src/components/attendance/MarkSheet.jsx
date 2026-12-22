import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarCheck, CheckCheck } from 'lucide-react';
import EmptyState from '../common/EmptyState.jsx';
import ErrorState from '../common/ErrorState.jsx';
import Spinner from '../common/Spinner.jsx';
import useFetch from '../../hooks/useFetch.js';
import { attendanceService } from '../../services/attendanceService.js';
import { ATTENDANCE_OPTIONS } from '../../config/constants.js';
import { toInputDate } from '../../utils/format.js';
import { cn } from '../../utils/cn.js';

const OPTION_STYLE = {
  present: 'bg-emerald-600 text-white border-emerald-600',
  late: 'bg-amber-500 text-white border-amber-500',
  absent: 'bg-margin-600 text-white border-margin-600',
};

const snapshot = (rows) => JSON.stringify(rows.map((r) => [r.id, r.status, r.remark]));

function StatusToggle({ name, value, onChange }) {
  return (
    <div role="radiogroup" aria-label={`Attendance for ${name}`} className="inline-flex overflow-hidden rounded-md border border-rule">
      {ATTENDANCE_OPTIONS.map((option, index) => {
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={`${option.label}, ${name}`}
            onClick={() => onChange(option.value)}
            className={cn(
              'border-l border-rule px-3 py-1.5 text-[13px] font-semibold transition-colors first:border-l-0',
              index === 0 && 'border-l-0',
              selected ? OPTION_STYLE[option.value] : 'bg-white text-ink-soft hover:bg-paper'
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export default function MarkSheet({ classId, date, onDirtyChange }) {
  const sheet = useFetch(() => attendanceService.sheet({ classId, date }), [classId, date], { enabled: Boolean(classId) });
  const [rows, setRows] = useState([]);
  const [baseline, setBaseline] = useState('[]');
  const [saving, setSaving] = useState(false);

  // Load the server's sheet into editable rows whenever a (new) sheet arrives
  useEffect(() => {
    if (!sheet.data) return;
    const next = sheet.data.data.students.map((s) => ({ id: s.student._id, student: s.student, status: s.status, remark: s.remark || '' }));
    setRows(next);
    setBaseline(snapshot(next));
  }, [sheet.data]);

  const dirty = snapshot(rows) !== baseline;
  useEffect(() => {
    onDirtyChange(dirty);
    return () => onDirtyChange(false);
  }, [dirty, onDirtyChange]);

  // Closing the tab with unsaved marks asks for confirmation
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const counts = useMemo(() => {
    const c = { present: 0, late: 0, absent: 0, unmarked: 0 };
    rows.forEach((r) => { c[r.status || 'unmarked'] += 1; });
    return c;
  }, [rows]);

  const setStatus = (id, status) => setRows((current) => current.map((r) => (r.id === id ? { ...r, status, remark: status === 'present' ? '' : r.remark } : r)));
  const setRemark = (id, remark) => setRows((current) => current.map((r) => (r.id === id ? { ...r, remark } : r)));
  const markAllPresent = () => setRows((current) => current.map((r) => ({ ...r, status: 'present', remark: '' })));

  const save = async () => {
    setSaving(true);
    try {
      await attendanceService.mark({
        classId,
        date,
        records: rows.map((r) => ({ student: r.id, status: r.status, remark: r.remark.trim() || undefined })),
      });
      toast.success('Attendance saved');
      setBaseline(snapshot(rows)); // saved: no longer "unsaved", even before the refreshed sheet arrives
      sheet.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!classId) return <EmptyState icon={CalendarCheck} title="Choose a class" description="Pick a class above to see its attendance sheet." />;
  if (!sheet.data && sheet.error) return <ErrorState error={sheet.error} onRetry={sheet.reload} />;
  if (!sheet.data) return <div className="flex justify-center py-16" role="status"><Spinner className="h-5 w-5 text-brand-600" /></div>;

  const info = sheet.data.data;
  if (rows.length === 0) {
    return <EmptyState icon={CalendarCheck} title="This class has no active students" description="Admit students to the class before taking attendance." />;
  }

  const canSave = dirty && counts.unmarked === 0 && !saving;
  const isToday = date === toInputDate();

  return (
    <div className={sheet.loading ? 'opacity-60 transition-opacity' : undefined}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule px-4 py-3">
        <ul className="flex flex-wrap items-center gap-2 text-sm" aria-label="Totals">
          <li className="badge badge-green">{counts.present} present</li>
          <li className="badge badge-amber">{counts.late} late</li>
          <li className="badge badge-red">{counts.absent} absent</li>
          {counts.unmarked > 0 && <li className="badge badge-gray">{counts.unmarked} not marked</li>}
        </ul>
        <button type="button" className="btn btn-secondary btn-sm" onClick={markAllPresent}>
          <CheckCheck className="h-4 w-4" aria-hidden="true" />
          Mark all present
        </button>
      </div>

      <ul className="divide-y divide-rule">
        {rows.map((row) => (
          <li key={row.id} className={cn('flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3', !row.status && 'bg-highlighter-100/40')}>
            <span className="w-10 shrink-0 text-sm tabular-nums text-ink-muted">{row.student.rollNumber || '-'}</span>
            <div className="min-w-0 flex-1 basis-40">
              <p className="truncate text-sm font-medium">{row.student.fullName}</p>
              <p className="text-[13px] text-ink-muted">{row.student.admissionNumber}</p>
            </div>
            {(row.status === 'late' || row.status === 'absent') && (
              <input
                className="input h-9 w-full max-w-[14rem] py-1 text-[13px] sm:w-56"
                placeholder="Reason (optional)"
                aria-label={`Reason for ${row.student.fullName}`}
                value={row.remark}
                maxLength={200}
                onChange={(e) => setRemark(row.id, e.target.value)}
              />
            )}
            <StatusToggle name={row.student.fullName} value={row.status} onChange={(status) => setStatus(row.id, status)} />
          </li>
        ))}
      </ul>

      <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 rounded-b-lg border-t border-rule bg-white px-4 py-3">
        <p className="text-sm text-ink-muted" aria-live="polite">
          {counts.unmarked > 0
            ? `Mark the remaining ${counts.unmarked} ${counts.unmarked === 1 ? 'student' : 'students'} to save.`
            : dirty
              ? 'You have unsaved changes.'
              : info.marked
                ? `Saved${info.markedBy ? ` by ${info.markedBy.name}` : ''}${isToday ? ' today' : ''}.`
                : 'Nothing to save yet.'}
        </p>
        <button type="button" className="btn btn-primary" onClick={save} disabled={!canSave}>
          {saving && <Spinner />}
          Save attendance
        </button>
      </div>
    </div>
  );
}

