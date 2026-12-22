import { useState } from 'react';
import { CalendarCheck } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import LoadingBlock from '../../components/common/LoadingBlock.jsx';
import NoStudentRecord from '../../components/common/NoStudentRecord.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import useAuth from '../../hooks/useAuth.js';
import useFetch from '../../hooks/useFetch.js';
import { attendanceService } from '../../services/attendanceService.js';
import { formatDate } from '../../utils/format.js';
import { cn } from '../../utils/cn.js';

const thisMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export default function StudentAttendance() {
  const { profile } = useAuth();
  const [month, setMonth] = useState(thisMonth());
  const [year, monthNumber] = month.split('-').map(Number);
  const { data, error, loading, reload } = useFetch(
    () => attendanceService.student(profile._id, { year, month: monthNumber }),
    [month],
    { enabled: Boolean(profile) }
  );

  if (!profile) return <><PageHeader title="Attendance" /><NoStudentRecord /></>;
  const info = data && data.data;

  return (
    <>
      <PageHeader title="Attendance" description="Days marked present, late or absent." />

      <div className="panel">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule p-4">
          <div>
            <label htmlFor="att-month" className="label">Month</label>
            <input id="att-month" type="month" className="input w-44" value={month} max={thisMonth()} onChange={(e) => e.target.value && setMonth(e.target.value)} />
          </div>
          {info && info.summary.total > 0 && (
            <dl className="flex flex-wrap gap-8 text-sm">
              <div><dt className="text-ink-muted">Attendance</dt><dd className={cn('font-display text-xl font-semibold tabular-nums', info.summary.percentage < 75 && 'text-margin-700')}>{info.summary.percentage}%</dd></div>
              <div><dt className="text-ink-muted">Present</dt><dd className="font-display text-xl font-semibold tabular-nums">{info.summary.present}</dd></div>
              <div><dt className="text-ink-muted">Late</dt><dd className="font-display text-xl font-semibold tabular-nums">{info.summary.late}</dd></div>
              <div><dt className="text-ink-muted">Absent</dt><dd className="font-display text-xl font-semibold tabular-nums">{info.summary.absent}</dd></div>
            </dl>
          )}
        </div>

        {!info && error ? (
          <div className="p-4"><ErrorState error={error} onRetry={reload} /></div>
        ) : !info ? (
          <LoadingBlock />
        ) : info.days.length === 0 ? (
          <EmptyState icon={CalendarCheck} title="No attendance for this month" description="Days appear here once the class teacher has marked them." />
        ) : (
          <div className={cn('overflow-x-auto', loading && 'opacity-60 transition-opacity')}>
            <table className="table">
              <thead><tr><th scope="col">Date</th><th scope="col">Status</th><th scope="col">Note</th></tr></thead>
              <tbody>
                {info.days.map((day) => (
                  <tr key={day.date}>
                    <td className="whitespace-nowrap">{new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(day.date))}</td>
                    <td><StatusBadge status={day.status} /></td>
                    <td className="text-ink-muted">{day.remark || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
