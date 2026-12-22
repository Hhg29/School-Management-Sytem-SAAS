import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Tabs from '../../components/common/Tabs.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import LoadingBlock from '../../components/common/LoadingBlock.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import MarksEntry from '../../components/exams/MarksEntry.jsx';
import ResultsTable from '../../components/exams/ResultsTable.jsx';
import useAuth from '../../hooks/useAuth.js';
import useFetch from '../../hooks/useFetch.js';
import { examService } from '../../services/examService.js';
import { ROLES } from '../../config/roles.js';
import { classLabel } from '../../utils/options.js';

const TABS = [
  { id: 'marks', label: 'Enter marks' },
  { id: 'results', label: 'Results' },
];

export default function ExamDetail() {
  const { id } = useParams();
  const { role } = useAuth();
  const base = `/${role}`;
  const [tab, setTab] = useState('marks');
  const [version, setVersion] = useState(0); // bumps after marks are saved so the Results tab refetches
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const exam = useFetch(() => examService.get(id), [id]);

  const back = <Link to={`${base}/exams`} className="btn btn-ghost -ml-3 mb-2 w-fit"><ArrowLeft className="h-4 w-4" aria-hidden="true" />All exams</Link>;
  if (!exam.data && exam.error) return <>{back}<ErrorState error={exam.error} onRetry={exam.reload} /></>;
  if (!exam.data) return <>{back}<LoadingBlock /></>;

  const data = exam.data.data;
  const togglePublish = async () => {
    setBusy(true);
    try {
      const result = await examService.publish(id, !data.isPublished);
      toast.success(result.message);
      setConfirming(false);
      exam.reload();
    } catch (err) {
      toast.error(err.message);
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {back}
      <PageHeader
        title={data.name}
        description={`${classLabel(data.class)}, ${data.academicYear}. ${data.subjects.length} ${data.subjects.length === 1 ? 'subject' : 'subjects'}.`}
        actions={
          <>
            <StatusBadge status={data.isPublished ? 'published' : 'hidden'} />
            {role === ROLES.ADMIN && (
              <button type="button" className="btn btn-secondary" onClick={() => (data.isPublished ? togglePublish() : setConfirming(true))} disabled={busy}>
                {data.isPublished ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                {data.isPublished ? 'Hide results' : 'Publish results'}
              </button>
            )}
          </>
        }
      />

      <div className="panel">
        <Tabs tabs={TABS} value={tab} onChange={setTab} label="Exam" />
        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          {tab === 'marks' ? <MarksEntry examId={id} onSaved={() => setVersion((v) => v + 1)} /> : <ResultsTable key={version} examId={id} basePath={base} />}
        </div>
      </div>

      <ConfirmDialog
        open={confirming}
        loading={busy}
        title="Publish these results?"
        confirmLabel="Publish results"
        message="Students and parents of this class will be able to see their marks and report cards straight away. You can hide them again later."
        onCancel={() => setConfirming(false)}
        onConfirm={togglePublish}
      />
    </>
  );
}
