import { CalendarDays } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import LoadingBlock from '../../components/common/LoadingBlock.jsx';
import useFetch from '../../hooks/useFetch.js';
import { teacherService } from '../../services/teacherService.js';
import { SCHOOL_DAYS } from '../../config/constants.js';
import { cn } from '../../utils/cn.js';

const TODAY = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][new Date().getDay()];

export default function TeacherTimetable() {
  const { data, error, reload } = useFetch(() => teacherService.myTimetable(), []);
  if (!data && error) return <><PageHeader title="Timetable" /><ErrorState error={error} onRetry={reload} /></>;
  if (!data) return <><PageHeader title="Timetable" /><LoadingBlock /></>;

  const week = data.data;
  const total = SCHOOL_DAYS.reduce((sum, d) => sum + week[d.value].length, 0);

  return (
    <>
      <PageHeader title="Timetable" description="Your teaching periods for the week, across all your classes." />
      {total === 0 ? (
        <div className="panel"><EmptyState icon={CalendarDays} title="No periods yet" description="Once the school office adds you to a class timetable, your periods appear here." /></div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {SCHOOL_DAYS.map(({ value, label }) => (
            <section key={value} aria-label={label} className={cn('panel p-4', value === TODAY && 'border-brand-300 ring-1 ring-brand-300')}>
              <h2 className="flex items-center justify-between text-base">
                {label}
                {value === TODAY && <span className="badge badge-blue">Today</span>}
              </h2>
              {week[value].length === 0 ? (
                <p className="mt-3 text-sm text-ink-faint">No periods</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {week[value].map((p, index) => (
                    <li key={index} className="rounded-md bg-paper px-3 py-2 text-sm">
                      <p className="font-medium">{p.subject.name}</p>
                      <p className="text-ink-muted">{p.class.displayName}{p.room ? `, ${p.room}` : ''}</p>
                      <p className="text-[13px] tabular-nums text-ink-muted">{p.startTime} to {p.endTime}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
