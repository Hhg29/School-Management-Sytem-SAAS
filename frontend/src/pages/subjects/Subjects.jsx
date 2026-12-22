import { useState } from 'react';
import toast from 'react-hot-toast';
import { BookOpen, Pencil, Plus, Trash2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import SearchInput from '../../components/common/SearchInput.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import LoadingBlock from '../../components/common/LoadingBlock.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import SubjectFormModal from '../../components/subjects/SubjectFormModal.jsx';
import useFetch from '../../hooks/useFetch.js';
import { subjectService } from '../../services/subjectService.js';

export default function Subjects() {
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(null); // null | 'new' | subject
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const list = useFetch(() => subjectService.list(), []);

  const subjects = (list.data && list.data.data) || [];
  const term = search.trim().toLowerCase();
  const shown = subjects.filter((s) => !term || `${s.name} ${s.code}`.toLowerCase().includes(term));

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await subjectService.remove(deleting._id);
      toast.success('Subject deleted');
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
        title="Subjects"
        description="The subjects your school teaches. Add them to classes from the Classes page."
        actions={<button type="button" className="btn btn-primary" onClick={() => setForm('new')}><Plus className="h-4 w-4" aria-hidden="true" />Add subject</button>}
      />

      <div className="panel">
        <div className="border-b border-rule p-4 sm:max-w-md">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by name or code" label="Search subjects" />
        </div>

        {list.error && !list.data ? (
          <div className="p-4"><ErrorState error={list.error} onRetry={list.reload} /></div>
        ) : !list.data ? (
          <LoadingBlock />
        ) : shown.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title={subjects.length ? 'No subjects match your search' : 'No subjects yet'}
            description={subjects.length ? 'Try a different name or code.' : 'Add the subjects your school teaches, then attach them to classes.'}
            action={!subjects.length && <button type="button" className="btn btn-primary" onClick={() => setForm('new')}>Add subject</button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Subject</th>
                  <th scope="col">Code</th>
                  <th scope="col">Description</th>
                  <th scope="col">Status</th>
                  <th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {shown.map((subject) => (
                  <tr key={subject._id}>
                    <td className="font-medium">{subject.name}</td>
                    <td><span className="badge badge-blue">{subject.code}</span></td>
                    <td className="max-w-xs truncate text-ink-muted">{subject.description || '-'}</td>
                    <td><StatusBadge status={subject.isActive ? 'active' : 'inactive'} /></td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <button type="button" className="btn btn-ghost btn-sm px-2" onClick={() => setForm(subject)} aria-label={`Edit ${subject.name}`} title="Edit"><Pencil className="h-4 w-4" aria-hidden="true" /></button>
                        <button type="button" className="btn btn-ghost btn-sm px-2 hover:bg-margin-50 hover:text-margin-700" onClick={() => setDeleting(subject)} aria-label={`Delete ${subject.name}`} title="Delete"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {form && <SubjectFormModal subject={form === 'new' ? null : form} onClose={() => setForm(null)} onSaved={() => { setForm(null); list.reload(); }} />}
      <ConfirmDialog
        open={Boolean(deleting)}
        danger
        loading={busy}
        title={deleting ? `Delete ${deleting.name}?` : ''}
        confirmLabel="Delete subject"
        message="Subjects that are already used by a class or an exam cannot be deleted. Mark those as inactive instead."
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
