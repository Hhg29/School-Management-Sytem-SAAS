import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, CalendarX, Megaphone } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import useFetch from '../../hooks/useFetch.js';
import { dashboardService } from '../../services/dashboardService.js';
import { APP } from '../../config/app.js';
import { formatCurrency, formatDate, formatPercent } from '../../utils/format.js';
import { cn } from '../../utils/cn.js';

const COLORS = { brand: '#2F49C9', cover: '#27397F', paid: '#10B981', partial: '#F59E0B', unpaid: '#DC4A55', grid: '#DDE3F0', axis: '#5B6580' };
const FEE_STATUS_LABEL = { paid: 'Paid', partial: 'Partly paid', unpaid: 'Unpaid' };

const compact = (value) => new Intl.NumberFormat(APP.locale, { notation: 'compact' }).format(value);
const axisProps = { tick: { fill: COLORS.axis, fontSize: 12 }, tickLine: false, axisLine: { stroke: COLORS.grid } };
const tooltipProps = { contentStyle: { borderRadius: 8, border: `1px solid ${COLORS.grid}`, fontSize: 13 }, cursor: { fill: 'rgba(47,73,201,0.06)' } };

function Kpi({ label, value, note }) {
  return (
    <div className="bg-white px-5 py-4">
      <p className="text-sm text-ink-muted">{label}</p>
      <p className="mt-1 font-display text-3xl font-semibold tabular-nums">{value}</p>
      {note && <p className="mt-1 text-[13px] text-ink-muted">{note}</p>}
    </div>
  );
}

function ChartPanel({ title, description, empty, ariaLabel, className, children }) {
  return (
    <section className={cn('panel p-5', className)}>
      <h2 className="text-base">{title}</h2>
      {description && <p className="text-[13px] text-ink-muted">{description}</p>}
      <div className="mt-4 h-64" role="img" aria-label={ariaLabel}>
        {empty ? (
          <div className="flex h-full items-center justify-center rounded-md border border-dashed border-rule px-6 text-center text-sm text-ink-muted">{empty}</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
        )}
      </div>
    </section>
  );
}

export default function AdminDashboard() {
  const { data, loading, error, reload } = useFetch(() => dashboardService.admin(), []);

  if (!data && loading) {
    return (
      <>
        <PageHeader title="Dashboard" />
        <div className="flex justify-center py-24" role="status"><Spinner className="h-6 w-6 text-brand-600" /></div>
      </>
    );
  }
  if (!data) {
    return (
      <>
        <PageHeader title="Dashboard" />
        <ErrorState error={error} onRetry={reload} />
      </>
    );
  }

  const { kpis, charts, announcements } = data.data;
  const noFees = charts.feeCollectionTrend.every((m) => m.collected === 0);
  const noAttendance = charts.attendanceTrend.every((d) => d.percentage === null);
  const feeStatusTotal = charts.feeStatus.reduce((sum, s) => sum + s.count, 0);
  const pendingAttendance = Math.max(kpis.totalClasses - kpis.classesMarkedToday, 0);

  return (
    <>
      <PageHeader title="Dashboard" description="How the school is doing today." />

      <section aria-label="Key numbers" className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-rule bg-rule lg:grid-cols-4">
        <Kpi label="Students" value={kpis.totalStudents} note={`In ${kpis.totalClasses} active ${kpis.totalClasses === 1 ? 'class' : 'classes'}`} />
        <Kpi label="Teachers" value={kpis.totalTeachers} note="Currently active" />
        <Kpi label="Fees collected" value={formatCurrency(kpis.feesCollected)} note={`${formatCurrency(kpis.feesCollectedThisMonth)} this month`} />
        <Kpi
          label="Attendance today"
          value={kpis.attendanceToday === null ? 'Not marked' : formatPercent(kpis.attendanceToday)}
          note={`${kpis.classesMarkedToday} of ${kpis.totalClasses} classes marked`}
        />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <ChartPanel
          title="Fee collection"
          description="Payments received in the last 6 months"
          empty={noFees && 'No payments have been recorded in the last 6 months.'}
          ariaLabel={`Bar chart of fees collected per month. ${charts.feeCollectionTrend.map((m) => `${m.label}: ${formatCurrency(m.collected)}`).join('. ')}`}
        >
          <BarChart data={charts.feeCollectionTrend} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={COLORS.grid} />
            <XAxis dataKey="label" {...axisProps} />
            <YAxis tickFormatter={compact} width={48} {...axisProps} />
            <Tooltip {...tooltipProps} formatter={(value) => [formatCurrency(value), 'Collected']} />
            <Bar dataKey="collected" fill={COLORS.brand} radius={[4, 4, 0, 0]} maxBarSize={44} />
          </BarChart>
        </ChartPanel>

        <ChartPanel
          title="Attendance"
          description="School-wide attendance over the last 7 days"
          empty={noAttendance && 'No attendance has been marked in the last 7 days.'}
          ariaLabel={`Line chart of daily attendance percentage. ${charts.attendanceTrend.map((d) => `${d.label}: ${d.percentage === null ? 'not marked' : `${d.percentage}%`}`).join('. ')}`}
        >
          <LineChart data={charts.attendanceTrend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={COLORS.grid} />
            <XAxis dataKey="label" {...axisProps} />
            <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} width={44} {...axisProps} />
            <Tooltip {...tooltipProps} formatter={(value) => [`${value}%`, 'Attendance']} />
            <Line type="monotone" dataKey="percentage" stroke={COLORS.brand} strokeWidth={2.5} dot={{ r: 3.5, fill: COLORS.brand }} connectNulls={false} />
          </LineChart>
        </ChartPanel>

        <ChartPanel
          title="Students per class"
          description="Active students in each class"
          empty={charts.studentsPerClass.length === 0 && 'No students have been admitted yet.'}
          ariaLabel={`Bar chart of students per class. ${charts.studentsPerClass.map((c) => `${c.name}: ${c.students}`).join('. ')}`}
        >
          <BarChart data={charts.studentsPerClass} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid horizontal={false} stroke={COLORS.grid} />
            <XAxis type="number" allowDecimals={false} {...axisProps} />
            <YAxis type="category" dataKey="name" width={92} {...axisProps} />
            <Tooltip {...tooltipProps} formatter={(value) => [value, 'Students']} />
            <Bar dataKey="students" fill={COLORS.cover} radius={[0, 4, 4, 0]} maxBarSize={26} />
          </BarChart>
        </ChartPanel>

        <section className="panel p-5">
          <h2 className="text-base">Fee status</h2>
          <p className="text-[13px] text-ink-muted">All invoices raised so far</p>
          {feeStatusTotal === 0 ? (
            <div className="mt-4 flex h-64 items-center justify-center rounded-md border border-dashed border-rule px-6 text-center text-sm text-ink-muted">No invoices have been raised yet.</div>
          ) : (
            <div className="mt-4 grid h-64 grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-4">
              <div className="h-full" role="img" aria-label={`Donut chart of invoice status. ${charts.feeStatus.map((s) => `${FEE_STATUS_LABEL[s.status]}: ${s.count}`).join('. ')}`}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={charts.feeStatus} dataKey="count" nameKey="status" innerRadius="58%" outerRadius="90%" paddingAngle={2} stroke="none">
                      {charts.feeStatus.map((s) => <Cell key={s.status} fill={COLORS[s.status]} />)}
                    </Pie>
                    <Tooltip {...tooltipProps} formatter={(value, name) => [value, FEE_STATUS_LABEL[name]]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-3 text-sm">
                {charts.feeStatus.map((s) => (
                  <li key={s.status} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COLORS[s.status] }} aria-hidden="true" />
                    <span>
                      <span className="block font-medium">{FEE_STATUS_LABEL[s.status]}: {s.count}</span>
                      <span className="block text-[13px] text-ink-muted">{formatCurrency(s.amount)} billed</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="panel p-5">
          <h2 className="text-base">Needs attention</h2>
          <ul className="mt-3 divide-y divide-rule">
            <li className="flex items-start gap-3 py-3">
              <AlertTriangle className={cn('mt-0.5 h-5 w-5 shrink-0', kpis.feesOverdue.invoices ? 'text-margin-600' : 'text-ink-faint')} aria-hidden="true" />
              <div className="min-w-0 text-sm">
                {kpis.feesOverdue.invoices ? (
                  <>
                    <p className="font-medium">{kpis.feesOverdue.invoices} overdue {kpis.feesOverdue.invoices === 1 ? 'invoice' : 'invoices'}</p>
                    <p className="text-ink-muted">{formatCurrency(kpis.feesOverdue.amount)} is past its due date.</p>
                    <Link to="/admin/fees?overdue=1" className="mt-1 inline-block font-semibold text-brand-700 hover:underline">View defaulters</Link>
                  </>
                ) : (
                  <p className="text-ink-muted">No overdue fees.</p>
                )}
              </div>
            </li>
            <li className="flex items-start gap-3 py-3">
              <CalendarX className={cn('mt-0.5 h-5 w-5 shrink-0', pendingAttendance ? 'text-highlighter-500' : 'text-ink-faint')} aria-hidden="true" />
              <div className="min-w-0 text-sm">
                {pendingAttendance ? (
                  <>
                    <p className="font-medium">{pendingAttendance} {pendingAttendance === 1 ? 'class has' : 'classes have'} no attendance today</p>
                    <Link to="/admin/attendance" className="mt-1 inline-block font-semibold text-brand-700 hover:underline">Mark attendance</Link>
                  </>
                ) : (
                  <p className="text-ink-muted">Attendance is marked for every class today.</p>
                )}
              </div>
            </li>
            <li className="flex items-start gap-3 py-3">
              <span className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div className="text-sm">
                <p className="font-medium">Outstanding balance</p>
                <p className="text-ink-muted">{formatCurrency(kpis.feesOutstanding)} still to be collected.</p>
              </div>
            </li>
          </ul>
        </section>

        <section className="panel p-5">
          <h2 className="text-base">Latest announcements</h2>
          {announcements.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">No announcements yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-rule">
              {announcements.map((item) => (
                <li key={item._id} className="flex items-start gap-3 py-3">
                  <Megaphone className={cn('mt-0.5 h-5 w-5 shrink-0', item.isPinned ? 'text-highlighter-500' : 'text-ink-faint')} aria-hidden="true" />
                  <div className="min-w-0 text-sm">
                    <p className="font-medium">{item.title}{item.isPinned && <span className="badge badge-gray ml-2">Pinned</span>}</p>
                    <p className="line-clamp-2 text-ink-muted">{item.content}</p>
                    <p className="mt-0.5 text-xs text-ink-faint">{formatDate(item.createdAt)}</p>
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
