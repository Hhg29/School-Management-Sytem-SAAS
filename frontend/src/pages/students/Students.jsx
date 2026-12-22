import { useState } from 'react';
import toast from 'react-hot-toast';
import { GraduationCap, Pencil, Plus, Trash2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import SearchInput from '../../components/common/SearchInput.jsx';
import Select from '../../components/common/Select.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import Avatar from '../../components/common/Avatar.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import StudentFormModal from '../../components/students/StudentFormModal.jsx';
import StudentDetailsModal from '../../components/students/StudentDetailsModal.jsx';
import useAuth from '../../hooks/useAuth.js';
import useDebounce from '../../hooks/useDebounce.js';
import useFetch from '../../hooks/useFetch.js';
import { studentService } from '../../services/studentService.js';
import { classService } from '../../services/classService.js';
import { ROLES } from '../../config/roles.js';
import { STUDENT_STATUSES } from '../../config/constants.js';
import { classLabel, classOptions } from '../../utils/options.js';

const PAGE_SIZE = 10;
const DEFAULT_FILTERS = { search: '', class: '', status: 'active' };

// Admins manage students; teachers get the same list, read-only and limited to their own classes
export default function Students() {
  const { role } = useAuth();
  const canManage = role === ROLES.ADMIN;

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null); // null | 'new' | student
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const search = useDebounce(filters.search);
  const classes = useFetch(() => classService.list(), []);
  const list = useFetch(
    () => studentService.list({ search, class: filters.class, status: filters.status, page, limit: PAGE_SIZE }),
    [search, filters.class, filters.status, page]
  );

  const classList = (classes.data && classes.data.data) || [];
  const students = (list.data && list.data.data) || [];
  const pagination = list.data && list.data.pagination;
  const filtered = Boolean(filters.search || filters.class || filters.status !== 'active');

  const changeFilter = (field) => (value) => {
    setFilters((current) => ({ ...current, [field]: value }));
    setPage(1);
  };

  const confirmDelete = async () => {
    setDeletingBusy(true);
    try {
      await studentService.remove(deleting._id);
      toast.success('Student deleted');
      setDeleting(null);
      if (students.length === 1 && page > 1) setPage(page - 1);
      else list.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeletingBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Students"
        description={canManage ? 'Admissions, class placement and guardian details.' : 'Students in the classes you teach.'}
        actions={canManage && (
          <button type="button" className="btn btn-primary" onClick={() => setForm('new')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add student
          </button>
        )}
      />

      <div className="panel">
        <div className="grid gap-3 border-b border-rule p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <SearchInput value={filters.search} onChange={changeFilter('search')} placeholder="Search by name, admission number or guardian" label="Search students" />
          <Select aria-label="Filter by class" value={filters.class} onChange={(e) => changeFilter('class')(e.target.value)} options={classOptions(classList)} placeholder="All classes" />
          <Select aria-label="Filter by status" value={filters.status} onChange={(e) => changeFilter('status')(e.target.value)} options={STUDENT_STATUSES} placeholder="All statuses" />
        </div>

        {list.error && !list.data ? (
          <div className="p-4"><ErrorState error={list.error} onRetry={list.reload} /></div>
        ) : !list.data ? (
          <div className="flex justify-center py-16" role="status"><Spinner className="h-5 w-5 text-brand-600" /></div>
        ) : students.length === 0 ? (
          filtered ? (
            <EmptyState
              icon={GraduationCap}
              title="No students match these filters"
              description="Try a different search, or clear the filters to see everyone."
              action={<button type="button" className="btn btn-secondary" onClick={() => { setFilters(DEFAULT_FILTERS); setPage(1); }}>Clear filters</button>}
            />
          ) : (
            <EmptyState
              icon={GraduationCap}
              title="No students yet"
              description={canManage ? 'Add the first student to start taking attendance and billing fees.' : 'Students appear here once they are admitted to your classes.'}
              action={canManage && <button type="button" className="btn btn-primary" onClick={() => setForm('new')}>Add student</button>}
            />
          )
        ) : (
          <div className={list.loading ? 'opacity-60 transition-opacity' : undefined} aria-busy={list.loading}>
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">Student</th>
                    <th scope="col">Class</th>
                    <th scope="col">Roll no.</th>
                    <th scope="col">Guardian</th>
                    <th scope="col">Status</th>
                    {canManage && <th scope="col"><span className="sr-only">Actions</span></th>}
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student._id}>
                      <td>
                        <button type="button" onClick={() => setViewing(student)} className="group flex items-center gap-3 text-left" aria-label={`View ${student.fullName}`}>
                          <Avatar name={student.fullName} size="sm" />
                          <span>
                            <span className="block font-medium group-hover:text-brand-700">{student.fullName}</span>
                            <span className="block text-[13px] text-ink-muted">{student.admissionNumber}</span>
                          </span>
                        </button>
                      </td>
                      <td>{classLabel(student.class)}</td>
                      <td>{student.rollNumber || '-'}</td>
                      <td>
                        <span className="block">{student.guardian && student.guardian.name}</span>
                        <span className="block text-[13px] text-ink-muted">{student.guardian && student.guardian.phone}</span>
                      </td>
                      <td><StatusBadge status={student.status} /></td>
                      {canManage && (
                        <td>
                          <div className="flex justify-end gap-1">
                            <button type="button" className="btn btn-ghost btn-sm px-2" onClick={() => setForm(student)} aria-label={`Edit ${student.fullName}`} title="Edit">
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button type="button" className="btn btn-ghost btn-sm px-2 hover:bg-margin-50 hover:text-margin-700" onClick={() => setDeleting(student)} aria-label={`Delete ${student.fullName}`} title="Delete">
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPage={setPage} noun="students" />
          </div>
        )}
      </div>

      {form && (
        <StudentFormModal
          student={form === 'new' ? null : form}
          classes={classList}
          onClose={() => setForm(null)}
          onSaved={() => { setForm(null); list.reload(); }}
        />
      )}
      {viewing && (
        <StudentDetailsModal
          student={viewing}
          canManage={canManage}
          onClose={() => setViewing(null)}
          onEdit={(student) => { setViewing(null); setForm(student); }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        danger
        loading={deletingBusy}
        title={deleting ? `Delete ${deleting.fullName}?` : ''}
        confirmLabel="Delete student"
        message={
          <>
            <p>This permanently removes the student together with their attendance, exam results, fee invoices and login.</p>
            <p className="mt-2">To keep the history, set the status to Inactive, Graduated or Transferred instead.</p>
          </>
        }
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
