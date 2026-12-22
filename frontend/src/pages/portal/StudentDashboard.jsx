import { Link } from 'react-router-dom';
import { Megaphone } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import LoadingBlock from '../../components/common/LoadingBlock.jsx';
import NoStudentRecord from '../../components/common/NoStudentRecord.jsx';
import useAuth from '../../hooks/useAuth.js';
import useFetch from '../../hooks/useFetch.js';
import { dashboardService } from '../../services/dashboardService.js';
import { formatCurrency, formatDate } from '../../utils/format.js';
import { classLabel } from '../../utils/options.js';
import { cn } from '../../utils/cn.js';

function Stat({ label, value, note, tone }) {
  return (
    <div className="bg-white px-5 py-4">
      <p className="text-sm text-ink-muted">{label}</p>
      <p className={cn('mt-1 font-display text-3xl font-semibold tabular-nums', tone === 'danger' && 'text-margin-700')}>{value}</p>
      {note && <p className="mt-1 text-[13px] text-ink-muted">{note}</p>}
    </div>
  );
}

export default function StudentDashboard() {
  const { profile } = useAuth();
  const { data, error, reload } = useFetch(() => dashboardService.student(), [], { enabled: Boolean(profile) });

  if (!profile) return <><PageHeader title="Dashboard" /><NoStudentRecord /></>;
  if (!data && error) return <><PageHeader title="Dashboard" /><ErrorState error={error} onRetry={reload} /></>;
  if (!data) return <><PageHeader title="Dashboard" /><LoadingBlock /></>;

  const { student, attendance, latestResult, fees, announcements } = data.data;

  return (
    <>
      <PageHeader title={student.fullName} description={`${classLabel(student.class)}, admission no. ${student.admissionNumber}`} />

      <section aria-label="Key numbers" className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-rule bg-rule lg:grid-cols-4">
        <Stat
          label="Attendance this month"
          value={attendance.total ? `${attendance.percentage}%` : 'No data'}
          note={attendance.total ? `${attendance.absent} absent, ${attendance.late} late` : 'Nothing marked yet this month'}
        />
        <Stat
          label="Latest result"
          value={latestResult ? `${latestResult.percentage}%` : 'None yet'}
          note={latestResult ? `${latestResult.exam}, grade ${latestResult.grade}` : 'Published results appear here'}
        />
        <Stat label="Fees to pay" value={formatCurrency(fees.outstanding)} note={`${fees.openInvoices} open ${fees.openInvoices === 1 ? 'invoice' : 'invoices'}`} tone={fees.overdueInvoices ? 'danger' : undefined} />
        <Stat label="Overdue invoices" value={fees.overdueInvoices} note={fees.overdueInvoices ? 'Please pay as soon as you can' : 'Nothing overdue'} tone={fees.overdueInvoices ? 'danger' : undefined} />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="panel p-5">
          <h2 className="text-base">Next payment</h2>
          {fees.nextDue ? (
            <div className="mt-3 text-sm">
              <p className="font-medium">{fees.nextDue.title}</p>
              <p className="text-ink-muted">{formatCurrency(fees.nextDue.balance)} due on {formatDate(fees.nextDue.dueDate)}</p>
              <Link to="/student/fees" className="mt-2 inline-block font-semibold text-brand-700 hover:underline">See all invoices</Link>
            </div>
          ) : (
            <p className="mt-3 text-sm text-ink-muted">Everything is paid. Thank you.</p>
          )}
          {latestResult && (
            <div className="mt-5 border-t border-rule pt-4 text-sm">
              <p className="font-medium">{latestResult.exam}</p>
              <Link to={`/student/report-card/${latestResult.examId}/${student._id}`} className="mt-1 inline-block font-semibold text-brand-700 hover:underline">Open the report card</Link>
            </div>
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
