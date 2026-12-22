import { Link } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import EmptyState from '../common/EmptyState.jsx';
import ErrorState from '../common/ErrorState.jsx';
import LoadingBlock from '../common/LoadingBlock.jsx';
import StatusBadge from '../common/StatusBadge.jsx';
import useFetch from '../../hooks/useFetch.js';
import { resultService } from '../../services/resultService.js';

function Stat({ label, value }) {
  return (
    <div>
      <dt className="text-ink-muted">{label}</dt>
      <dd className="font-display text-xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

export default function ResultsTable({ examId, basePath }) {
  const { data, error, reload } = useFetch(() => resultService.forExam(examId), [examId]);

  if (!data && error) return <div className="p-4"><ErrorState error={error} onRetry={reload} /></div>;
  if (!data) return <LoadingBlock />;
  if (data.data.length === 0) {
    return <EmptyState icon={ClipboardList} title="No marks entered yet" description="Enter marks on the first tab and the ranked results appear here." />;
  }

  const { stats, exam } = data;
  return (
    <div>
      <dl className="flex flex-wrap gap-x-10 gap-y-3 border-b border-rule px-4 py-4 text-sm">
        <Stat label="Students with marks" value={stats.students} />
        <Stat label="Pass rate" value={`${stats.passRate}%`} />
        <Stat label="Passed" value={stats.passed} />
        <Stat label="Failed" value={stats.failed} />
        <Stat label="Class average" value={`${stats.average}%`} />
        <Stat label="Highest" value={`${stats.highest}%`} />
      </dl>

      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Rank</th>
              <th scope="col">Student</th>
              {exam.subjects.map((cfg) => <th key={cfg.subject._id} scope="col" className="text-right">{cfg.subject.code}</th>)}
              <th scope="col" className="text-right">Total</th>
              <th scope="col" className="text-right">%</th>
              <th scope="col">Grade</th>
              <th scope="col">Result</th>
              <th scope="col"><span className="sr-only">Report card</span></th>
            </tr>
          </thead>
          <tbody>
            {data.data.map((r) => {
              const byId = new Map(r.marks.map((m) => [m.subject._id, m]));
              return (
                <tr key={r._id}>
                  <td className="font-semibold tabular-nums">{r.rank}</td>
                  <td>
                    <span className="block font-medium">{r.student.fullName}</span>
                    <span className="block text-[13px] text-ink-muted">Roll {r.student.rollNumber || '-'}</span>
                  </td>
                  {exam.subjects.map((cfg) => {
                    const mark = byId.get(cfg.subject._id);
                    const failed = mark && mark.obtainedMarks < cfg.passingMarks;
                    return <td key={cfg.subject._id} className={`text-right ${failed ? 'font-semibold text-margin-700' : ''}`}>{mark ? mark.obtainedMarks : '-'}</td>;
                  })}
                  <td className="text-right">{r.totalObtained}/{r.totalMax}</td>
                  <td className="text-right font-medium">{r.percentage}%</td>
                  <td>{r.grade}</td>
                  <td><StatusBadge status={r.result} /></td>
                  <td className="text-right">
                    <Link to={`${basePath}/report-card/${examId}/${r.student._id}`} className="btn btn-ghost btn-sm" aria-label={`Report card for ${r.student.fullName}`}>Report card</Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
