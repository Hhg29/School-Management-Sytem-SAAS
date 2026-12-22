import { useState } from 'react';
import toast from 'react-hot-toast';
import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import SearchInput from '../../components/common/SearchInput.jsx';
import Select from '../../components/common/Select.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import LoadingBlock from '../../components/common/LoadingBlock.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Avatar from '../../components/common/Avatar.jsx';
import TeacherFormModal from '../../components/teachers/TeacherFormModal.jsx';
import useDebounce from '../../hooks/useDebounce.js';
import useFetch from '../../hooks/useFetch.js';
import { teacherService } from '../../services/teacherService.js';
import { subjectService } from '../../services/subjectService.js';
import { TEACHER_STATUSES } from '../../config/constants.js';

const PAGE_SIZE = 10;

export default function Teachers() {
  const [filters, setFilters] = useState({ search: '', status: '' });
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const search = useDebounce(filters.search);
  const subjects = useFetch(() => subjectService.list({ isActive: 'true' }), []);
  const list = useFetch(() => teacherService.list({ search, status: filters.status, page, limit: PAGE_SIZE }), [search, filters.status, page]);

  const teachers = (list.data && list.data.data) || [];
  const filtered = Boolean(filters.search || filters.status);
  const change = (field) => (value) => {
    setFilters((current) => ({ ...current, [field]: value }));
    setPage(1);
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await teacherService.remove(deleting._id);
      toast.success('Teacher deleted');
      setDeleting(null);
      if (teachers.length === 1 && page > 1) setPage(page - 1);
      else list.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Teachers"
        description="Staff records, the subjects they teach and the classes they are assigned to."
        actions={<button type="button" className="btn btn-primary" onClick={() => setForm('new')}><Plus className="h-4 w-4" aria-hidden="true" />Add teacher</button>}
      />

      <div className="panel">
        <div className="grid gap-3 border-b border-rule p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <SearchInput value={filters.search} onChange={change('search')} placeholder="Search by name, employee ID or phone" label="Search teachers" />
          <Select aria-label="Filter by status" value={filters.status} onChange={(e) => change('status')(e.target.value)} options={TEACHER_STATUSES} placeholder="All statuses" />
        </div>

        {list.error && !list.data ? (
          <div className="p-4"><ErrorState error={list.error} onRetry={list.reload} /></div>
        ) : !list.data ? (
          <LoadingBlock />
        ) : teachers.length === 0 ? (
          <EmptyState
            icon={Users}
            title={filtered ? 'No teachers match these filters' : 'No teachers yet'}
            description={filtered ? 'Try a different search, or clear the filters.' : 'Add your first teacher, then assign them to classes.'}
            action={filtered
              ? <button type="button" className="btn btn-secondary" onClick={() => { setFilters({ search: '', status: '' }); setPage(1); }}>Clear filters</button>
              : <button type="button" className="btn btn-primary" onClick={() => setForm('new')}>Add teacher</button>}
          />
        ) : (
          <div className={list.loading ? 'opacity-60 transition-opacity' : undefined} aria-busy={list.loading}>
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">Teacher</th>
                    <th scope="col">Subjects</th>
                    <th scope="col">Classes</th>
                    <th scope="col">Contact</th>
                    <th scope="col">Status</th>
                    <th scope="col"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {teachers.map((teacher) => (
                    <tr key={teacher._id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <Avatar name={teacher.fullName} size="sm" />
                          <span>
                            <span className="block font-medium">{teacher.fullName}</span>
                            <span className="block text-[13px] text-ink-muted">{teacher.employeeId}</span>
                          </span>
                        </div>
                      </td>
                      <td>{teacher.subjects.length ? teacher.subjects.map((s) => s.name).join(', ') : <span className="text-ink-faint">None</span>}</td>
                      <td>{teacher.classes.length ? teacher.classes.map((c) => `${c.name} - ${c.section}`).join(', ') : <span className="text-ink-faint">None</span>}</td>
                      <td>
                        <span className="block">{teacher.phone}</span>
                        <span className="block text-[13px] text-ink-muted">{teacher.user ? teacher.user.email : teacher.email || 'No login'}</span>
                      </td>
                      <td><StatusBadge status={teacher.status} /></td>
                      <td>
                        <div className="flex justify-end gap-1">
                          <button type="button" className="btn btn-ghost btn-sm px-2" onClick={() => setForm(teacher)} aria-label={`Edit ${teacher.fullName}`} title="Edit"><Pencil className="h-4 w-4" aria-hidden="true" /></button>
                          <button type="button" className="btn btn-ghost btn-sm px-2 hover:bg-margin-50 hover:text-margin-700" onClick={() => setDeleting(teacher)} aria-label={`Delete ${teacher.fullName}`} title="Delete"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={list.data.pagination} onPage={setPage} noun="teachers" />
          </div>
        )}
      </div>

      {form && (
        <TeacherFormModal
          teacher={form === 'new' ? null : form}
          subjects={(subjects.data && subjects.data.data) || []}
          onClose={() => setForm(null)}
          onSaved={() => { setForm(null); list.reload(); }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        danger
        loading={busy}
        title={deleting ? `Delete ${deleting.fullName}?` : ''}
        confirmLabel="Delete teacher"
        message="The teacher's login is removed and they are unassigned from every class and timetable slot. Their past attendance and marks are kept."
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
