import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, GraduationCap } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Tabs from '../../components/common/Tabs.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import LoadingBlock from '../../components/common/LoadingBlock.jsx';
import SubjectsTab from '../../components/classes/SubjectsTab.jsx';
import TimetableTab from '../../components/classes/TimetableTab.jsx';
import useFetch from '../../hooks/useFetch.js';
import { classService } from '../../services/classService.js';
import { subjectService } from '../../services/subjectService.js';
import { teacherService } from '../../services/teacherService.js';
import { classLabel } from '../../utils/options.js';

const TABS = [
  { id: 'subjects', label: 'Subjects and teachers' },
  { id: 'timetable', label: 'Timetable' },
  { id: 'students', label: 'Students' },
];

function StudentsTab({ classId }) {
  const { data, error, reload } = useFetch(() => classService.students(classId), [classId]);
  if (!data && error) return <div className="p-4"><ErrorState error={error} onRetry={reload} /></div>;
  if (!data) return <LoadingBlock />;
  if (data.data.length === 0) return <EmptyState icon={GraduationCap} title="No students in this class" description="Admit students from the Students page." />;
  return (
    <div className="overflow-x-auto">
      <table className="table">
        <thead><tr><th scope="col">Roll no.</th><th scope="col">Student</th><th scope="col">Admission no.</th><th scope="col">Guardian</th></tr></thead>
        <tbody>
          {data.data.map((s) => (
            <tr key={s._id}>
              <td className="text-ink-muted">{s.rollNumber || '-'}</td>
              <td className="font-medium">{s.fullName}</td>
              <td>{s.admissionNumber}</td>
              <td>{s.guardian && `${s.guardian.name}, ${s.guardian.phone}`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ClassDetail() {
  const { id } = useParams();
  const [tab, setTab] = useState('subjects');
  const cls = useFetch(() => classService.get(id), [id]);
  const subjects = useFetch(() => subjectService.list({ isActive: 'true' }), []);
  const teachers = useFetch(() => teacherService.list({ status: 'active', limit: 100 }), []);

  const back = <Link to="/admin/classes" className="btn btn-ghost -ml-3 mb-2 w-fit"><ArrowLeft className="h-4 w-4" aria-hidden="true" />All classes</Link>;

  if (!cls.data && cls.error) return <>{back}<ErrorState error={cls.error} onRetry={cls.reload} /></>;
  if (!cls.data || !subjects.data || !teachers.data) return <>{back}<LoadingBlock /></>;

  const data = cls.data.data;
  // Keep subjects already attached to the class selectable even if they were later made inactive
  const subjectList = [...subjects.data.data];
  data.subjects.forEach((s) => { if (!subjectList.some((x) => x._id === s.subject._id)) subjectList.push(s.subject); });
  const teacherList = teachers.data.data;

  return (
    <>
      {back}
      <PageHeader
        title={classLabel(data)}
        description={`Academic year ${data.academicYear}. Class teacher: ${data.classTeacher ? `${data.classTeacher.firstName} ${data.classTeacher.lastName}` : 'not assigned'}. ${data.studentCount} of ${data.capacity} seats filled.`}
      />
      <div className="panel">
        <Tabs tabs={TABS} value={tab} onChange={setTab} label="Class settings" />
        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          {tab === 'subjects' && <SubjectsTab key={data.updatedAt} cls={data} subjects={subjectList} teachers={teacherList} onSaved={cls.reload} />}
          {tab === 'timetable' && <TimetableTab key={data.updatedAt} cls={data} teachers={teacherList} onSaved={cls.reload} />}
          {tab === 'students' && <StudentsTab classId={id} />}
        </div>
      </div>
    </>
  );
}
