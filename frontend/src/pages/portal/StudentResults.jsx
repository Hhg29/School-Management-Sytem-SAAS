import { Link } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import LoadingBlock from '../../components/common/LoadingBlock.jsx';
import NoStudentRecord from '../../components/common/NoStudentRecord.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import useAuth from '../../hooks/useAuth.js';
import useFetch from '../../hooks/useFetch.js';
import { resultService } from '../../services/resultService.js';
import { EXAM_TYPES } from '../../config/constants.js';

const typeLabel = (value) => (EXAM_TYPES.find((t) => t.value === value) || {}).label || value;

export default function StudentResults() {
  const { profile } = useAuth();
  const { data, error, reload } = useFetch(() => resultService.forStudent(profile._id), [], { enabled: Boolean(profile) });

  if (!profile) return <><PageHeader title="Results" /><NoStudentRecord /></>;

  return (
    <>
      <PageHeader title="Results" description="Exam results published by the school." />
      <div className="panel">
        {!data && error ? (
          <div className="p-4"><ErrorState error={error} onRetry={reload} /></div>
        ) : !data ? (
          <LoadingBlock />
        ) : data.data.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No results yet" description="Results appear here once the school publishes them." />
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Exam</th>
                  <th scope="col" className="text-right">Marks</th>
                  <th scope="col" className="text-right">Percentage</th>
                  <th scope="col">Grade</th>
                  <th scope="col">Result</th>
                  <th scope="col"><span className="sr-only">Report card</span></th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((r) => (
                  <tr key={r._id}>
                    <td>
                      <span className="block font-medium">{r.exam.name}</span>
                      <span className="block text-[13px] text-ink-muted">{typeLabel(r.exam.examType)}, {r.exam.academicYear}</span>
                    </td>
                    <td className="text-right tabular-nums">{r.totalObtained} / {r.totalMax}</td>
                    <td className="text-right font-medium tabular-nums">{r.percentage}%</td>
                    <td>{r.grade}</td>
                    <td><StatusBadge status={r.result} /></td>
                    <td className="text-right">
                      <Link to={`/student/report-card/${r.exam._id}/${profile._id}`} className="btn btn-secondary btn-sm" aria-label={`Report card for ${r.exam.name}`}>Report card</Link>
                    </td>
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
