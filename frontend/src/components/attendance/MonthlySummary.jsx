import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import EmptyState from '../common/EmptyState.jsx';
import ErrorState from '../common/ErrorState.jsx';
import Spinner from '../common/Spinner.jsx';
import useFetch from '../../hooks/useFetch.js';
import { attendanceService } from '../../services/attendanceService.js';
import { cn } from '../../utils/cn.js';

const LOW_ATTENDANCE = 75;
const thisMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export default function MonthlySummary({ classId }) {
  const [month, setMonth] = useState(thisMonth());
  const [year, monthNumber] = month.split('-').map(Number);
  const summary = useFetch(
    () => attendanceService.classSummary({ classId, year, month: monthNumber }),
    [classId, month],
    { enabled: Boolean(classId) && Boolean(month) }
  );

  const info = summary.data && summary.data.data;
  const lowCount = info ? info.students.filter((s) => s.total > 0 && s.percentage < LOW_ATTENDANCE).length : 0;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule px-4 py-3">
        <div>
          <label htmlFor="summary-month" className="label">Month</label>
          <input id="summary-month" type="month" className="input w-44" value={month} max={thisMonth()} onChange={(e) => e.target.value && setMonth(e.target.value)} />
        </div>
        {info && (
          <dl className="flex gap-8 text-sm">
            <div>
              <dt className="text-ink-muted">Days marked</dt>
              <dd className="font-display text-xl font-semibold tabular-nums">{info.daysMarked}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Class average</dt>
              <dd className="font-display text-xl font-semibold tabular-nums">{info.daysMarked ? `${info.classAverage}%` : '-'}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Below {LOW_ATTENDANCE}%</dt>
              <dd className={cn('font-display text-xl font-semibold tabular-nums', lowCount > 0 && 'text-margin-600')}>{lowCount}</dd>
            </div>
          </dl>
        )}
      </div>

      {!classId ? (
        <EmptyState icon={BarChart3} title="Choose a class" description="Pick a class above to see its monthly attendance." />
      ) : !info && summary.error ? (
        <ErrorState error={summary.error} onRetry={summary.reload} />
      ) : !info ? (
        <div className="flex justify-center py-16" role="status"><Spinner className="h-5 w-5 text-brand-600" /></div>
      ) : info.students.length === 0 ? (
        <EmptyState icon={BarChart3} title="This class has no active students" />
      ) : (
        <div className={cn('overflow-x-auto', summary.loading && 'opacity-60 transition-opacity')}>
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Roll no.</th>
                <th scope="col">Student</th>
                <th scope="col" className="text-right">Present</th>
                <th scope="col" className="text-right">Late</th>
                <th scope="col" className="text-right">Absent</th>
                <th scope="col" className="text-right">Days</th>
                <th scope="col" className="min-w-[12rem]">Attendance</th>
              </tr>
            </thead>
            <tbody>
              {info.students.map((row) => {
                const low = row.total > 0 && row.percentage < LOW_ATTENDANCE;
                return (
                  <tr key={row.student._id}>
                    <td className="text-ink-muted">{row.student.rollNumber || '-'}</td>
                    <td className="font-medium">{row.student.fullName}</td>
                    <td className="text-right">{row.present}</td>
                    <td className="text-right">{row.late}</td>
                    <td className="text-right">{row.absent}</td>
                    <td className="text-right">{row.total}</td>
                    <td>
                      {row.total === 0 ? (
                        <span className="text-ink-faint">No data</span>
                      ) : (
                        <div className="flex items-center gap-3">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-paper" aria-hidden="true">
                            <div className={cn('h-full rounded-full', low ? 'bg-margin-500' : 'bg-emerald-500')} style={{ width: `${row.percentage}%` }} />
                          </div>
                          <span className={cn('w-14 text-right font-semibold tabular-nums', low && 'text-margin-600')}>{row.percentage}%</span>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
