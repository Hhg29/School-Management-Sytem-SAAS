import { useState } from 'react';
import toast from 'react-hot-toast';
import { Megaphone, Pencil, Pin, Plus, Trash2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import LoadingBlock from '../../components/common/LoadingBlock.jsx';
import AnnouncementFormModal from '../../components/announcements/AnnouncementFormModal.jsx';
import useAuth from '../../hooks/useAuth.js';
import useFetch from '../../hooks/useFetch.js';
import { announcementService } from '../../services/announcementService.js';
import { classService } from '../../services/classService.js';
import { ROLES } from '../../config/roles.js';
import { ANNOUNCEMENT_AUDIENCES } from '../../config/constants.js';
import { formatDate } from '../../utils/format.js';
import { cn } from '../../utils/cn.js';

const PAGE_SIZE = 10;
const audienceLabel = (value) => (ANNOUNCEMENT_AUDIENCES.find((a) => a.value === value) || {}).label || value;

// Everyone can read; only admins post, edit and delete
export default function Announcements() {
  const { role } = useAuth();
  const canManage = role === ROLES.ADMIN;
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const list = useFetch(() => announcementService.list({ page, limit: PAGE_SIZE }), [page]);
  const classes = useFetch(() => classService.list({ isActive: 'true' }), [], { enabled: canManage });
  const items = (list.data && list.data.data) || [];

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await announcementService.remove(deleting._id);
      toast.success('Announcement deleted');
      setDeleting(null);
      if (items.length === 1 && page > 1) setPage(page - 1);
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
        title="Announcements"
        description={canManage ? 'Notices for teachers, students and parents.' : 'Notices from the school.'}
        actions={canManage && <button type="button" className="btn btn-primary" onClick={() => setForm('new')}><Plus className="h-4 w-4" aria-hidden="true" />New announcement</button>}
      />

      <div className="panel">
        {list.error && !list.data ? (
          <div className="p-4"><ErrorState error={list.error} onRetry={list.reload} /></div>
        ) : !list.data ? (
          <LoadingBlock />
        ) : items.length === 0 ? (
          <EmptyState
            icon={Megaphone}
            title="No announcements"
            description={canManage ? 'Post a notice and the people it is for will see it on their dashboard.' : 'New notices from the school will appear here.'}
            action={canManage && <button type="button" className="btn btn-primary" onClick={() => setForm('new')}>New announcement</button>}
          />
        ) : (
          <div className={list.loading ? 'opacity-60 transition-opacity' : undefined}>
            <ul className="divide-y divide-rule">
              {items.map((item) => {
                const expired = item.expiresAt && new Date(item.expiresAt) < new Date();
                return (
                  <li key={item._id} className="flex gap-4 px-5 py-4">
                    <Megaphone className={cn('mt-1 h-5 w-5 shrink-0', item.isPinned ? 'text-highlighter-500' : 'text-ink-faint')} aria-hidden="true" />
                    <article className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <h2 className="text-base">{item.title}</h2>
                        {item.isPinned && <span className="badge badge-gray"><Pin className="mr-1 h-3 w-3" aria-hidden="true" />Pinned</span>}
                        {item.priority === 'high' && <span className="badge badge-red">Important</span>}
                        {expired && <span className="badge badge-gray">Expired</span>}
                      </div>
                      <p className="mt-1 whitespace-pre-line text-sm text-ink-soft">{item.content}</p>
                      <p className="mt-2 text-[13px] text-ink-muted">
                        {formatDate(item.createdAt)}
                        {item.createdBy ? `, ${item.createdBy.name}` : ''}
                        {item.class ? `, only ${item.class.name} - ${item.class.section}` : ''}
                        {canManage ? `. For: ${item.audience.map(audienceLabel).join(', ')}` : ''}
                        {item.expiresAt ? `. Visible until ${formatDate(item.expiresAt)}` : ''}
                      </p>
                    </article>
                    {canManage && (
                      <div className="flex shrink-0 items-start gap-1">
                        <button type="button" className="btn btn-ghost btn-sm px-2" onClick={() => setForm(item)} aria-label={`Edit ${item.title}`} title="Edit"><Pencil className="h-4 w-4" aria-hidden="true" /></button>
                        <button type="button" className="btn btn-ghost btn-sm px-2 hover:bg-margin-50 hover:text-margin-700" onClick={() => setDeleting(item)} aria-label={`Delete ${item.title}`} title="Delete"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            <Pagination pagination={list.data.pagination} onPage={setPage} noun="announcements" />
          </div>
        )}
      </div>

      {form && (
        <AnnouncementFormModal
          announcement={form === 'new' ? null : form}
          classes={(classes.data && classes.data.data) || []}
          onClose={() => setForm(null)}
          onSaved={() => { setForm(null); list.reload(); }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        danger
        loading={busy}
        title={deleting ? `Delete "${deleting.title}"?` : ''}
        confirmLabel="Delete announcement"
        message="It disappears for everyone straight away."
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
