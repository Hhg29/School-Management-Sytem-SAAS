import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Pencil, Plus, School, Settings2, Trash2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import LoadingBlock from '../../components/common/LoadingBlock.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import ClassFormModal from '../../components/classes/ClassFormModal.jsx';
import useFetch from '../../hooks/useFetch.js';
import { classService } from '../../services/classService.js';
import { teacherService } from '../../services/teacherService.js';

export default function Classes() {
  const [form, setForm] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const list = useFetch(() => classService.list(), []);
  const teachers = useFetch(() => teacherService.list({ status: 'active', limit: 100 }), []);

  const classes = (list.data && list.data.data) || [];

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await classService.remove(deleting._id);
      toast.success('Class deleted');
      setDeleting(null);
      list.reload();
    } catch (err) {
      toast.error(err.message);
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Classes"
        description="Sections, class teachers, subjects and weekly timetables."
        actions={<button type="button" className="btn btn-primary" onClick={() => setForm('new')}><Plus className="h-4 w-4" aria-hidden="true" />Add class</button>}
      />

      <div className="panel">
        {list.error && !list.data ? (
          <div className="p-4"><ErrorState error={list.error} onRetry={list.reload} /></div>
        ) : !list.data ? (
          <LoadingBlock />
        ) : classes.length === 0 ? (
          <EmptyState icon={School} title="No classes yet" description="Create a class, then add its subjects and admit students." action={<button type="button" className="btn btn-primary" onClick={() => setForm('new')}>Add class</button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Class</th>
                  <th scope="col">Academic year</th>
                  <th scope="col">Class teacher</th>
                  <th scope="col" className="text-right">Students</th>
                  <th scope="col" className="text-right">Subjects</th>
                  <th scope="col">Status</th>
                  <th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {classes.map((cls) => (
                  <tr key={cls._id}>
                    <td>
                      <Link to={`/admin/classes/${cls._id}`} className="font-medium hover:text-brand-700 hover:underline">{cls.name} - {cls.section}</Link>
                    </td>
                    <td>{cls.academicYear}</td>
                    <td>{cls.classTeacher ? cls.classTeacher.fullName : <span className="text-ink-faint">Not assigned</span>}</td>
                    <td className="text-right">{cls.studentCount} <span className="text-ink-faint">of {cls.capacity}</span></td>
                    <td className="text-right">{cls.subjects.length}</td>
                    <td><StatusBadge status={cls.isActive ? 'active' : 'inactive'} /></td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <Link to={`/admin/classes/${cls._id}`} className="btn btn-secondary btn-sm" aria-label={`Manage ${cls.name} - ${cls.section}`}>
                          <Settings2 className="h-4 w-4" aria-hidden="true" />
                          Manage
                        </Link>
                        <button type="button" className="btn btn-ghost btn-sm px-2" onClick={() => setForm(cls)} aria-label={`Edit ${cls.name} - ${cls.section}`} title="Edit"><Pencil className="h-4 w-4" aria-hidden="true" /></button>
                        <button type="button" className="btn btn-ghost btn-sm px-2 hover:bg-margin-50 hover:text-margin-700" onClick={() => setDeleting(cls)} aria-label={`Delete ${cls.name} - ${cls.section}`} title="Delete"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {form && (
        <ClassFormModal
          cls={form === 'new' ? null : form}
          teachers={(teachers.data && teachers.data.data) || []}
          onClose={() => setForm(null)}
          onSaved={() => { setForm(null); list.reload(); }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        danger
        loading={busy}
        title={deleting ? `Delete ${deleting.name} - ${deleting.section}?` : ''}
        confirmLabel="Delete class"
        message="A class that still has students, or has exam, fee or attendance history, cannot be deleted. Mark it inactive instead."
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
