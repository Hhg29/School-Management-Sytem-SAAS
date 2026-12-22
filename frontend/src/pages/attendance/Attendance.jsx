import { useCallback, useEffect, useState } from 'react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Select from '../../components/common/Select.jsx';
import Tabs from '../../components/common/Tabs.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import MarkSheet from '../../components/attendance/MarkSheet.jsx';
import MonthlySummary from '../../components/attendance/MonthlySummary.jsx';
import useAuth from '../../hooks/useAuth.js';
import useFetch from '../../hooks/useFetch.js';
import { classService } from '../../services/classService.js';
import { ROLES } from '../../config/roles.js';
import { classOptions } from '../../utils/options.js';
import { toInputDate } from '../../utils/format.js';
import { School } from 'lucide-react';

const TABS = [
  { id: 'mark', label: 'Mark attendance' },
  { id: 'summary', label: 'Monthly summary' },
];

// Shared by admins and teachers; the API already limits a teacher's class list to their own classes
export default function Attendance() {
  const { role } = useAuth();
  const classes = useFetch(() => classService.list({ isActive: 'true' }), []);
  const classList = (classes.data && classes.data.data) || [];

  const [tab, setTab] = useState('mark');
  const [classId, setClassId] = useState('');
  const [date, setDate] = useState(toInputDate());
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState(null); // a class/date change waiting for "discard changes?" confirmation

  // Start on the first class so a teacher with one class sees the sheet straight away
  useEffect(() => {
    if (!classId && classList.length) setClassId(classList[0]._id);
  }, [classList, classId]);

  const handleDirty = useCallback((value) => setDirty(value), []);

  const request = (change) => {
    if (dirty && tab === 'mark') setPending(change);
    else apply(change);
  };
  const apply = (change) => {
    if (change.field === 'class') setClassId(change.value);
    else setDate(change.value);
    setPending(null);
  };

  const selectedClass = classList.find((c) => c._id === classId);

  return (
    <>
      <PageHeader
        title="Attendance"
        description={role === ROLES.TEACHER ? 'Mark attendance for the classes you teach.' : 'Mark daily attendance and review monthly summaries.'}
      />

      {classes.error && !classes.data ? (
        <ErrorState error={classes.error} onRetry={classes.reload} />
      ) : !classes.data ? (
        <div className="flex justify-center py-16" role="status"><Spinner className="h-5 w-5 text-brand-600" /></div>
      ) : classList.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={School}
            title={role === ROLES.TEACHER ? 'No classes assigned to you yet' : 'No classes yet'}
            description={role === ROLES.TEACHER ? 'Ask the school office to assign you to a class.' : 'Create a class and admit students before taking attendance.'}
          />
        </div>
      ) : (
        <div className="panel">
          <div className="flex flex-wrap items-end gap-4 border-b border-rule p-4">
            <div className="w-full sm:w-64">
              <label htmlFor="attendance-class" className="label">Class</label>
              <Select id="attendance-class" value={classId} onChange={(e) => request({ field: 'class', value: e.target.value })} options={classOptions(classList)} />
            </div>
            {tab === 'mark' && (
              <div className="w-full sm:w-48">
                <label htmlFor="attendance-date" className="label">Date</label>
                <input
                  id="attendance-date"
                  type="date"
                  className="input"
                  value={date}
                  max={toInputDate()}
                  onChange={(e) => e.target.value && request({ field: 'date', value: e.target.value })}
                />
              </div>
            )}
            {selectedClass && <p className="pb-2 text-sm text-ink-muted">Academic year {selectedClass.academicYear}</p>}
          </div>

          <Tabs tabs={TABS} value={tab} onChange={(next) => (dirty ? setPending({ field: 'tab', value: next }) : setTab(next))} label="Attendance views" />

          <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
            {tab === 'mark' ? (
              <MarkSheet key={`${classId}-${date}`} classId={classId} date={date} onDirtyChange={handleDirty} />
            ) : (
              <MonthlySummary classId={classId} />
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pending)}
        title="Discard unsaved attendance?"
        message="You have marked attendance that has not been saved. If you continue, those changes are lost."
        confirmLabel="Discard changes"
        danger
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending.field === 'tab') {
            setTab(pending.value);
            setPending(null);
          } else {
            apply(pending);
          }
        }}
      />
    </>
  );
}
