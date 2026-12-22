import { useState } from 'react';
import toast from 'react-hot-toast';
import { Copy, Plus, Trash2 } from 'lucide-react';
import Select from '../common/Select.jsx';
import Spinner from '../common/Spinner.jsx';
import { classService } from '../../services/classService.js';
import { SCHOOL_DAYS } from '../../config/constants.js';
import { cn } from '../../utils/cn.js';

const toMinutes = (time) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};
const fromMinutes = (total) => `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;

const initialDays = (cls) =>
  Object.fromEntries(
    SCHOOL_DAYS.map(({ value }) => {
      const day = cls.timetable.find((d) => d.day === value);
      return [value, day ? day.periods.map((p) => ({
        subject: p.subject._id, teacher: p.teacher ? p.teacher._id : '', startTime: p.startTime, endTime: p.endTime, room: p.room || '',
      })) : []];
    })
  );

export default function TimetableTab({ cls, teachers, onSaved }) {
  const [days, setDays] = useState(() => initialDays(cls));
  const [errors, setErrors] = useState([]);
  const [saving, setSaving] = useState(false);

  const classSubjects = cls.subjects.map((s) => s.subject);
  const subjectTeacher = (subjectId) => {
    const entry = cls.subjects.find((s) => s.subject._id === subjectId);
    return entry && entry.teacher ? entry.teacher._id : '';
  };
  const subjectOptions = classSubjects.map((s) => ({ value: s._id, label: s.name }));
  const teacherOptions = teachers.map((t) => ({ value: t._id, label: t.fullName }));

  const patch = (day, index, changes) => {
    setErrors([]);
    setDays((current) => ({ ...current, [day]: current[day].map((p, i) => (i === index ? { ...p, ...changes } : p)) }));
  };
  const addPeriod = (day) => {
    setErrors([]);
    setDays((current) => {
      const list = current[day];
      const last = list[list.length - 1];
      const start = last ? last.endTime : '08:00';
      const subject = classSubjects[list.length % classSubjects.length]._id;
      return { ...current, [day]: [...list, { subject, teacher: subjectTeacher(subject), startTime: start, endTime: fromMinutes(toMinutes(start) + 40), room: '' }] };
    });
  };
  const removePeriod = (day, index) => setDays((current) => ({ ...current, [day]: current[day].filter((_, i) => i !== index) }));
  const copyMonday = () => {
    setErrors([]);
    setDays((current) => ({ ...current, tuesday: [...current.monday], wednesday: [...current.monday], thursday: [...current.monday], friday: [...current.monday] }));
    toast.success('Monday copied to Tuesday to Friday. Save to keep it.');
  };

  const save = async () => {
    const problems = [];
    SCHOOL_DAYS.forEach(({ value, label }) => {
      const sorted = [...days[value]].sort((a, b) => a.startTime.localeCompare(b.startTime));
      sorted.forEach((p, i) => {
        if (!p.subject) problems.push(`${label}: choose a subject for every period`);
        else if (!p.startTime || !p.endTime || p.startTime >= p.endTime) problems.push(`${label}: each period must end after it starts`);
        else if (i > 0 && sorted[i - 1].endTime > p.startTime) problems.push(`${label}: periods at ${sorted[i - 1].startTime} and ${p.startTime} overlap`);
      });
    });
    if (problems.length) {
      setErrors([...new Set(problems)]);
      return;
    }

    const timetable = SCHOOL_DAYS.filter(({ value }) => days[value].length).map(({ value }) => ({
      day: value,
      periods: [...days[value]].sort((a, b) => a.startTime.localeCompare(b.startTime)).map((p) => ({
        subject: p.subject, teacher: p.teacher || undefined, startTime: p.startTime, endTime: p.endTime, room: p.room.trim() || undefined,
      })),
    }));
    setSaving(true);
    try {
      await classService.setTimetable(cls._id, timetable);
      toast.success('Timetable saved');
      onSaved();
    } catch (err) {
      setErrors([err.message]);
    } finally {
      setSaving(false);
    }
  };

  if (classSubjects.length === 0) {
    return <p className="p-6 text-sm text-ink-muted">Add subjects to this class first (the Subjects tab). The timetable can only use the class's subjects.</p>;
  }

  return (
    <div className="p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-muted">Add the periods of each day. Teachers default to the class's subject teacher.</p>
        <button type="button" className="btn btn-secondary btn-sm" onClick={copyMonday} disabled={days.monday.length === 0}>
          <Copy className="h-4 w-4" aria-hidden="true" />
          Copy Monday to Tuesday-Friday
        </button>
      </div>

      <div className="space-y-6">
        {SCHOOL_DAYS.map(({ value, label }) => (
          <section key={value} aria-label={label}>
            <h3 className="mb-2 text-base">{label}</h3>
            {days[value].length === 0 && <p className="mb-2 text-sm text-ink-faint">No periods</p>}
            <ul className="space-y-2">
              {days[value].map((period, index) => (
                <li key={index} className="grid grid-cols-2 items-center gap-2 sm:grid-cols-[7rem_7rem_minmax(0,1fr)_minmax(0,1fr)_6rem_auto]">
                  <input type="time" className="input" aria-label={`${label} period ${index + 1} start`} value={period.startTime} onChange={(e) => patch(value, index, { startTime: e.target.value })} />
                  <input type="time" className="input" aria-label={`${label} period ${index + 1} end`} value={period.endTime} onChange={(e) => patch(value, index, { endTime: e.target.value })} />
                  <Select aria-label={`${label} period ${index + 1} subject`} value={period.subject} onChange={(e) => patch(value, index, { subject: e.target.value, teacher: subjectTeacher(e.target.value) })} options={subjectOptions} />
                  <Select aria-label={`${label} period ${index + 1} teacher`} value={period.teacher} onChange={(e) => patch(value, index, { teacher: e.target.value })} options={teacherOptions} placeholder="No teacher" />
                  <input className="input" aria-label={`${label} period ${index + 1} room`} placeholder="Room" value={period.room} onChange={(e) => patch(value, index, { room: e.target.value })} maxLength={30} />
                  <button type="button" className="btn btn-ghost btn-sm px-2 hover:bg-margin-50 hover:text-margin-700" onClick={() => removePeriod(value, index)} aria-label={`Remove ${label} period ${index + 1}`}>
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" className={cn('btn btn-ghost btn-sm mt-2')} onClick={() => addPeriod(value)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add period on {label}
            </button>
          </section>
        ))}
      </div>

      {errors.length > 0 && (
        <ul role="alert" className="mt-5 space-y-1 rounded-md border border-margin-200 bg-margin-50 px-3 py-2.5 text-sm text-margin-700">
          {errors.map((message) => <li key={message}>{message}</li>)}
        </ul>
      )}
      <div className="mt-5 flex justify-end">
        <button type="button" className="btn btn-primary" onClick={save} disabled={saving}>
          {saving && <Spinner />}
          Save timetable
        </button>
      </div>
    </div>
  );
}
