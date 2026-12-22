import { Link } from 'react-router-dom';
import { CalendarCheck, ClipboardList, Megaphone } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import LoadingBlock from '../../components/common/LoadingBlock.jsx';
import useFetch from '../../hooks/useFetch.js';
import { dashboardService } from '../../services/dashboardService.js';
import { formatDate, formatPercent } from '../../utils/format.js';
import { cn } from '../../utils/cn.js';

function Stat({ label, value, note }) {
  return (
    <div className="bg-white px-5 py-4">
      <p className="text-sm text-ink-muted">{label}</p>
      <p className="mt-1 font-display text-3xl font-semibold tabular-nums">{value}</p>
      {note && <p className="mt-1 text-[13px] text-ink-muted">{note}</p>}
    </div>
  );
}

export default function TeacherDashboard() {
  const { data, error, reload } = useFetch(() => dashboardService.teacher(), []);
  if (!data && error) return <><PageHeader title="Dashboard" /><ErrorState error={error} onRetry={reload} /></>;
  if (!data) return <><PageHeader title="Dashboard" /><LoadingBlock /></>;

  const { teacher, stats, classes, todaySchedule, upcomingExams, announcements } = data.data;
  const subjects = teacher.subjects.map((s) => s.name).join(', ');

  return (
    <>
      <PageHeader title={`Welcome, ${teacher.fullName}`} description={subjects ? `You teach ${subjects}.` : 'Your classes and today\'s schedule.'} />

      <section aria-label="Key numbers" className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-rule bg-rule lg:grid-cols-4">
        <Stat label="Classes" value={stats.classes} />
        <Stat label="Students" value={stats.students} />
        <Stat label="Attendance marked today" value={`${stats.attendanceMarkedToday} of ${stats.classes}`} />
        <Stat label="Still to mark" value={stats.attendancePendingToday} note={stats.attendancePendingToday ? 'Classes without attendance today' : 'All done for today'} />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="panel p-5">
          <h2 className="text-base">My classes</h2>
          {classes.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">You are not assigned to any class yet. Ask the school office.</p>
          ) : (
            <ul className="mt-3 divide-y divide-rule">
              {classes.map((cls) => (
                <li key={cls._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="text-sm">
                    <p className="font-medium">{cls.displayName}{cls.isClassTeacher && <span className="badge badge-blue ml-2">Class teacher</span>}</p>
                    <p className="text-ink-muted">{cls.studentCount} students</p>
                  </div>
                  {cls.attendanceMarkedToday ? (
                    <span className="badge badge-green">Marked, {formatPercent(cls.attendanceToday)} present</span>
                  ) : (
                    <Link to="/teacher/attendance" className="btn btn-secondary btn-sm"><CalendarCheck className="h-4 w-4" aria-hidden="true" />Mark attendance</Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel p-5">
          <h2 className="text-base">Today's schedule</h2>
          {todaySchedule.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">You have no periods today. <Link to="/teacher/timetable" className="font-semibold text-brand-700 hover:underline">See the weekly timetable</Link></p>
          ) : (
            <ul className="mt-3 divide-y divide-rule">
              {todaySchedule.map((p, index) => (
                <li key={index} className="flex items-center gap-4 py-3 text-sm">
                  <span className="w-28 shrink-0 tabular-nums text-ink-muted">{p.startTime} to {p.endTime}</span>
                  <span className="font-medium">{p.subject.name}</span>
                  <span className="text-ink-muted">{p.class.displayName}{p.room ? `, ${p.room}` : ''}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel p-5">
          <h2 className="text-base">Upcoming exams</h2>
          {upcomingExams.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">No exams are scheduled for your classes.</p>
          ) : (
            <ul className="mt-3 divide-y divide-rule">
              {upcomingExams.map((exam) => (
                <li key={exam._id} className="flex items-start gap-3 py-3 text-sm">
                  <ClipboardList className="mt-0.5 h-5 w-5 shrink-0 text-ink-faint" aria-hidden="true" />
                  <div>
                    <Link to={`/teacher/exams/${exam._id}`} className="font-medium hover:text-brand-700 hover:underline">{exam.name}</Link>
                    <p className="text-ink-muted">{exam.class.name} - {exam.class.section}, starts {formatDate(exam.startDate)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel p-5">
          <h2 className="text-base">Announcements</h2>
          {announcements.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">Nothing new from the school.</p>
          ) : (
            <ul className="mt-3 divide-y divide-rule">
              {announcements.map((item) => (
                <li key={item._id} className="flex items-start gap-3 py-3 text-sm">
                  <Megaphone className={cn('mt-0.5 h-5 w-5 shrink-0', item.isPinned ? 'text-highlighter-500' : 'text-ink-faint')} aria-hidden="true" />
                  <div>
                    <p className="font-medium">{item.title}</p>
                    <p className="line-clamp-2 text-ink-muted">{item.content}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
