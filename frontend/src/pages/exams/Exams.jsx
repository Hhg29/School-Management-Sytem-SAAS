import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ClipboardList, Pencil, Plus, Trash2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import SearchInput from '../../components/common/SearchInput.jsx';
import Select from '../../components/common/Select.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import LoadingBlock from '../../components/common/LoadingBlock.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import ExamFormModal from '../../components/exams/ExamFormModal.jsx';
import useAuth from '../../hooks/useAuth.js';
import useDebounce from '../../hooks/useDebounce.js';
import useFetch from '../../hooks/useFetch.js';
import { examService } from '../../services/examService.js';
import { classService } from '../../services/classService.js';
import { ROLES } from '../../config/roles.js';
import { EXAM_TYPES } from '../../config/constants.js';
import { formatDate } from '../../utils/format.js';
import { classLabel, classOptions } from '../../utils/options.js';

const PAGE_SIZE = 10;
const typeLabel = (value) => (EXAM_TYPES.find((t) => t.value === value) || {}).label || value;
const PUBLISHED_OPTIONS = [{ value: 'true', label: 'Published' }, { value: 'false', label: 'Not published' }];

// Shared by admins and teachers (teachers see and create exams only for their own classes)
export default function Exams() {
  const { role } = useAuth();
  const isAdmin = role === ROLES.ADMIN;
  const [filters, setFilters] = useState({ search: '', class: '', isPublished: '' });
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const search = useDebounce(filters.search);
  const classes = useFetch(() => classService.list({ isActive: 'true' }), []);
  const classList = (classes.data && classes.data.data) || [];
  const list = useFetch(
    () => examService.list({ search, class: filters.class, isPublished: filters.isPublished, page, limit: PAGE_SIZE }),
    [search, filters.class, filters.isPublished, page]
  );
  const exams = (list.data && list.data.data) || [];
  const filtered = Boolean(filters.search || filters.class || filters.isPublished);

  const change = (field) => (value) => {
    setFilters((current) => ({ ...current, [field]: value }));
    setPage(1);
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await examService.remove(deleting._id);
      toast.success('Exam deleted');
      setDeleting(null);
      if (exams.length === 1 && page > 1) setPage(page - 1);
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
        title={isAdmin ? 'Exams and results' : 'Exams and marks'}
        description={isAdmin ? 'Create exams, enter marks, publish results and print report cards.' : 'Create exams for your classes and enter marks for the subjects you teach.'}
        actions={<button type="button" className="btn btn-primary" onClick={() => setForm('new')} disabled={!classList.length}><Plus className="h-4 w-4" aria-hidden="true" />Create exam</button>}
      />

      <div className="panel">
        <div className="grid gap-3 border-b border-rule p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <SearchInput value={filters.search} onChange={change('search')} placeholder="Search by exam name" label="Search exams" />
          <Select aria-label="Filter by class" value={filters.class} onChange={(e) => change('class')(e.target.value)} options={classOptions(classList)} placeholder="All classes" />
          <Select aria-label="Filter by results" value={filters.isPublished} onChange={(e) => change('isPublished')(e.target.value)} options={PUBLISHED_OPTIONS} placeholder="Any results status" />
        </div>

        {list.error && !list.data ? (
          <div className="p-4"><ErrorState error={list.error} onRetry={list.reload} /></div>
        ) : !list.data ? (
          <LoadingBlock />
        ) : exams.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title={filtered ? 'No exams match these filters' : 'No exams yet'}
            description={filtered ? 'Try a different search, or clear the filters.' : 'Create an exam for a class, then enter the marks.'}
            action={filtered
              ? <button type="button" className="btn btn-secondary" onClick={() => { setFilters({ search: '', class: '', isPublished: '' }); setPage(1); }}>Clear filters</button>
              : classList.length > 0 && <button type="button" className="btn btn-primary" onClick={() => setForm('new')}>Create exam</button>}
          />
        ) : (
          <div className={list.loading ? 'opacity-60 transition-opacity' : undefined} aria-busy={list.loading}>
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">Exam</th>
                    <th scope="col">Class</th>
                    <th scope="col">Dates</th>
                    <th scope="col" className="text-right">Subjects</th>
                    <th scope="col">Results</th>
                    <th scope="col"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {exams.map((exam) => (
                    <tr key={exam._id}>
                      <td>
                        <Link to={`/${role}/exams/${exam._id}`} className="font-medium hover:text-brand-700 hover:underline">{exam.name}</Link>
                        <span className="block text-[13px] text-ink-muted">{typeLabel(exam.examType)}, {exam.academicYear}</span>
                      </td>
                      <td>{classLabel(exam.class)}</td>
                      <td className="whitespace-nowrap">{exam.startDate ? `${formatDate(exam.startDate)}${exam.endDate ? ` to ${formatDate(exam.endDate)}` : ''}` : '-'}</td>
                      <td className="text-right">{exam.subjects.length}</td>
                      <td><StatusBadge status={exam.isPublished ? 'published' : 'hidden'} /></td>
                      <td>
                        <div className="flex justify-end gap-1">
                          <Link to={`/${role}/exams/${exam._id}`} className="btn btn-secondary btn-sm" aria-label={`Open marks and results for ${exam.name}, ${classLabel(exam.class)}`}>Marks and results</Link>
                          <button type="button" className="btn btn-ghost btn-sm px-2" onClick={() => setForm(exam)} aria-label={`Edit ${exam.name}, ${classLabel(exam.class)}`} title="Edit"><Pencil className="h-4 w-4" aria-hidden="true" /></button>
                          {isAdmin && <button type="button" className="btn btn-ghost btn-sm px-2 hover:bg-margin-50 hover:text-margin-700" onClick={() => setDeleting(exam)} aria-label={`Delete ${exam.name}, ${classLabel(exam.class)}`} title="Delete"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={list.data.pagination} onPage={setPage} noun="exams" />
          </div>
        )}
      </div>

      {form && <ExamFormModal exam={form === 'new' ? null : form} classes={classList} onClose={() => setForm(null)} onSaved={() => { setForm(null); list.reload(); }} />}
      <ConfirmDialog
        open={Boolean(deleting)}
        danger
        loading={busy}
        title={deleting ? `Delete ${deleting.name}?` : ''}
        confirmLabel="Delete exam"
        message="The exam and every mark entered for it are removed permanently."
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
