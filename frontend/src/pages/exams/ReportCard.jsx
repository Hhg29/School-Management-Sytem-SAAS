import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import ErrorState from '../../components/common/ErrorState.jsx';
import LoadingBlock from '../../components/common/LoadingBlock.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import useAuth from '../../hooks/useAuth.js';
import useFetch from '../../hooks/useFetch.js';
import { resultService } from '../../services/resultService.js';
import { APP } from '../../config/app.js';
import { ROLES } from '../../config/roles.js';
import { EXAM_TYPES, GRADE_SCALE } from '../../config/constants.js';
import { formatDate } from '../../utils/format.js';
import { classLabel } from '../../utils/options.js';
import { cn } from '../../utils/cn.js';

const typeLabel = (value) => (EXAM_TYPES.find((t) => t.value === value) || {}).label || value;

export default function ReportCard() {
  const { examId, studentId } = useParams();
  const { role } = useAuth();
  const { data, error, reload } = useFetch(() => resultService.reportCard(examId, studentId), [examId, studentId]);

  const backTo = role === ROLES.STUDENT ? '/student/results' : `/${role}/exams/${examId}`;
  const back = <Link to={backTo} className="btn btn-ghost -ml-3 w-fit"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Back</Link>;

  if (!data && error) return <>{back}<div className="mt-3"><ErrorState error={error} onRetry={reload} title="Could not load this report card" /></div></>;
  if (!data) return <>{back}<LoadingBlock /></>;

  const { student, class: cls, exam, subjects, summary, remarks, generatedAt } = data.data;

  return (
    <>
      <div className="mb-4 flex items-center justify-between print:hidden">
        {back}
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>
          <Printer className="h-4 w-4" aria-hidden="true" />
          Print report card
        </button>
      </div>

      <article className="mx-auto max-w-3xl rounded-lg border border-rule bg-white p-6 sm:p-10 print:max-w-none print:rounded-none print:border-0 print:p-0" aria-label="Report card">
        <header className="border-b-2 border-ink pb-4 text-center">
          <p className="font-display text-2xl font-semibold">{APP.schoolName}</p>
          <p className="mt-1 text-sm text-ink-muted">Report card</p>
          <h1 className="mt-3 text-xl">{exam.name}</h1>
          <p className="text-sm text-ink-muted">{typeLabel(exam.examType)}, academic year {exam.academicYear}</p>
        </header>

        <dl className="mt-5 grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
          <div><dt className="inline text-ink-muted">Student: </dt><dd className="inline font-medium">{student.fullName}</dd></div>
          <div><dt className="inline text-ink-muted">Class: </dt><dd className="inline font-medium">{classLabel(cls)}</dd></div>
          <div><dt className="inline text-ink-muted">Admission no.: </dt><dd className="inline font-medium">{student.admissionNumber}</dd></div>
          <div><dt className="inline text-ink-muted">Roll no.: </dt><dd className="inline font-medium">{student.rollNumber || '-'}</dd></div>
          <div><dt className="inline text-ink-muted">Date of birth: </dt><dd className="inline font-medium">{formatDate(student.dateOfBirth)}</dd></div>
          <div><dt className="inline text-ink-muted">Guardian: </dt><dd className="inline font-medium">{student.guardian ? student.guardian.name : '-'}</dd></div>
        </dl>

        {!summary.complete && (
          <p role="note" className="mt-5 rounded-md border border-highlighter-300 bg-highlighter-100 px-3 py-2 text-sm print:border-ink">
            Some subjects have no marks yet, so this report card is not final.
          </p>
        )}

        <table className="mt-6 w-full text-sm">
          <thead>
            <tr className="border-y border-ink text-left">
              <th scope="col" className="py-2 pr-3 font-semibold">Subject</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">Total</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">Passing</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">Obtained</th>
              <th scope="col" className="px-3 py-2 font-semibold">Grade</th>
              <th scope="col" className="py-2 pl-3 font-semibold">Result</th>
            </tr>
          </thead>
          <tbody>
            {subjects.map((s) => (
              <tr key={s.subject._id} className="border-b border-rule">
                <td className="py-2 pr-3 font-medium">{s.subject.name}</td>
                <td className="px-3 py-2 text-right tabular-nums">{s.totalMarks}</td>
                <td className="px-3 py-2 text-right tabular-nums">{s.passingMarks}</td>
                <td className={cn('px-3 py-2 text-right font-semibold tabular-nums', s.status === 'fail' && 'text-margin-700')}>{s.obtainedMarks === null ? '-' : s.obtainedMarks}</td>
                <td className="px-3 py-2">{s.grade || '-'}</td>
                <td className="py-2 pl-3">{s.status === 'pending' ? <span className="text-ink-faint">Pending</span> : <StatusBadge status={s.status} />}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-b-2 border-ink font-semibold">
              <td className="py-2 pr-3">Total</td>
              <td className="px-3 py-2 text-right tabular-nums">{summary.totalMax}</td>
              <td />
              <td className="px-3 py-2 text-right tabular-nums">{summary.totalObtained}</td>
              <td colSpan={2} />
            </tr>
          </tfoot>
        </table>

        <section aria-label="Summary" className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            ['Percentage', `${summary.percentage}%`],
            ['Grade', `${summary.grade} (${summary.remark})`],
            ['Result', summary.result === 'pass' ? 'Pass' : 'Fail'],
            ['Position', `${summary.rank} of ${summary.classSize}`],
          ].map(([label, value]) => (
            <div key={label} className="rounded-md border border-rule px-3 py-2.5 print:border-ink">
              <p className="text-xs text-ink-muted">{label}</p>
              <p className={cn('font-display text-lg font-semibold', label === 'Result' && summary.result === 'fail' && 'text-margin-700')}>{value}</p>
            </div>
          ))}
        </section>

        {remarks && <p className="mt-5 text-sm"><span className="text-ink-muted">Teacher's remarks: </span>{remarks}</p>}

        <section aria-label="Grading scale" className="mt-6 text-[13px] text-ink-muted">
          <p className="font-medium text-ink-soft">Grading scale</p>
          <p>{GRADE_SCALE.map((g) => `${g.grade}: ${g.range.toLowerCase()}`).join('; ')}. Failing any subject gives an overall grade of F.</p>
        </section>

        <footer className="mt-12 grid grid-cols-2 gap-12 text-center text-sm">
          <div className="border-t border-ink pt-2">Class teacher</div>
          <div className="border-t border-ink pt-2">Principal</div>
        </footer>
        <p className="mt-6 text-center text-xs text-ink-faint">Generated on {formatDate(generatedAt)}</p>
      </article>
    </>
  );
}
