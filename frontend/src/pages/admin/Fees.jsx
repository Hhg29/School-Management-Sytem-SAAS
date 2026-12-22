import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, FilePlus2, ReceiptText, Settings2, Wand2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import SearchInput from '../../components/common/SearchInput.jsx';
import Select from '../../components/common/Select.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import FeeDetailsModal from '../../components/fees/FeeDetailsModal.jsx';
import PaymentModal from '../../components/fees/PaymentModal.jsx';
import GenerateFeesModal from '../../components/fees/GenerateFeesModal.jsx';
import FeeStructureModal from '../../components/fees/FeeStructureModal.jsx';
import InvoiceModal from '../../components/fees/InvoiceModal.jsx';
import useDebounce from '../../hooks/useDebounce.js';
import useFetch from '../../hooks/useFetch.js';
import { feeService } from '../../services/feeService.js';
import { classService } from '../../services/classService.js';
import { FEE_STATUSES, MONTHS } from '../../config/constants.js';
import { formatCurrency, formatDate, formatPercent } from '../../utils/format.js';
import { classLabel, classOptions } from '../../utils/options.js';
import { cn } from '../../utils/cn.js';

const PAGE_SIZE = 10;
const thisYear = new Date().getFullYear();
const YEARS = [thisYear + 1, thisYear, thisYear - 1, thisYear - 2].map((y) => ({ value: String(y), label: String(y) }));

function Stat({ label, value, note, tone }) {
  return (
    <div className="bg-white px-5 py-4">
      <p className="text-sm text-ink-muted">{label}</p>
      <p className={cn('mt-1 font-display text-2xl font-semibold tabular-nums', tone === 'danger' && 'text-margin-700')}>{value}</p>
      {note && <p className="mt-0.5 text-[13px] text-ink-muted">{note}</p>}
    </div>
  );
}

export default function Fees() {
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState({
    search: '', class: '', month: '', year: '', status: '', overdue: searchParams.get('overdue') === '1',
  });
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null); // { type, ... }

  const search = useDebounce(filters.search);
  const classes = useFetch(() => classService.list(), []);
  const classList = (classes.data && classes.data.data) || [];
  const activeClasses = classList.filter((c) => c.isActive);

  const summary = useFetch(() => feeService.summary({ class: filters.class, month: filters.month, year: filters.year }), [filters.class, filters.month, filters.year]);
  const list = useFetch(
    () => feeService.list({
      search, class: filters.class, month: filters.month, year: filters.year, status: filters.status,
      defaulters: filters.overdue, page, limit: PAGE_SIZE,
    }),
    [search, filters.class, filters.month, filters.year, filters.status, filters.overdue, page]
  );

  const fees = (list.data && list.data.data) || [];
  const stats = summary.data && summary.data.data;
  const filtered = Boolean(filters.search || filters.class || filters.month || filters.year || filters.status || filters.overdue);

  const change = (field) => (value) => {
    setFilters((current) => ({ ...current, [field]: value }));
    setPage(1);
  };
  const refresh = () => {
    list.reload();
    summary.reload();
  };
  const close = () => setModal(null);

  return (
    <>
      <PageHeader
        title="Fees"
        description="Invoices, payments and families who still owe."
        actions={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModal({ type: 'structure' })}>
              <Settings2 className="h-4 w-4" aria-hidden="true" />
              Fee structures
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setModal({ type: 'invoice' })} disabled={!activeClasses.length}>
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              New invoice
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setModal({ type: 'generate' })} disabled={!activeClasses.length}>
              <Wand2 className="h-4 w-4" aria-hidden="true" />
              Generate invoices
            </button>
          </>
        }
      />

      <section aria-label="Fee totals" className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-rule bg-rule lg:grid-cols-4">
        <Stat label="Billed" value={stats ? formatCurrency(stats.billed) : '-'} note={stats ? `${stats.invoices} ${stats.invoices === 1 ? 'invoice' : 'invoices'}` : undefined} />
        <Stat label="Collected" value={stats ? formatCurrency(stats.collected) : '-'} note={stats ? `${formatPercent(stats.collectionRate)} of billed` : undefined} />
        <Stat label="Outstanding" value={stats ? formatCurrency(stats.outstanding) : '-'} />
        <Stat label="Overdue" value={stats ? formatCurrency(stats.overdue.amount) : '-'} note={stats ? `${stats.overdue.invoices} ${stats.overdue.invoices === 1 ? 'invoice' : 'invoices'} past due` : undefined} tone={stats && stats.overdue.invoices ? 'danger' : undefined} />
      </section>

      <div className="panel">
        <div className="space-y-3 border-b border-rule p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))]">
            <SearchInput value={filters.search} onChange={change('search')} placeholder="Search student or invoice number" label="Search invoices" className="sm:col-span-2 lg:col-span-1" />
            <Select aria-label="Filter by class" value={filters.class} onChange={(e) => change('class')(e.target.value)} options={classOptions(classList)} placeholder="All classes" />
            <Select aria-label="Filter by month" value={filters.month} onChange={(e) => change('month')(e.target.value)} options={MONTHS} placeholder="Any month" />
            <Select aria-label="Filter by year" value={filters.year} onChange={(e) => change('year')(e.target.value)} options={YEARS} placeholder="Any year" />
            <Select aria-label="Filter by status" value={filters.status} onChange={(e) => change('status')(e.target.value)} options={FEE_STATUSES} placeholder="Any status" />
          </div>
          <label className="flex w-fit items-center gap-2.5 text-sm">
            <input type="checkbox" className="h-4 w-4 rounded border-rule text-brand-600" checked={filters.overdue} onChange={(e) => change('overdue')(e.target.checked)} />
            <span>Show only overdue invoices <span className="text-ink-muted">(defaulters)</span></span>
          </label>
        </div>

        {list.error && !list.data ? (
          <div className="p-4"><ErrorState error={list.error} onRetry={list.reload} /></div>
        ) : !list.data ? (
          <div className="flex justify-center py-16" role="status"><Spinner className="h-5 w-5 text-brand-600" /></div>
        ) : fees.length === 0 ? (
          filtered ? (
            <EmptyState
              icon={ReceiptText}
              title={filters.overdue ? 'No overdue invoices' : 'No invoices match these filters'}
              description={filters.overdue ? 'Every invoice that is past its due date has been paid.' : 'Try a different search, or clear the filters.'}
              action={<button type="button" className="btn btn-secondary" onClick={() => { setFilters({ search: '', class: '', month: '', year: '', status: '', overdue: false }); setPage(1); }}>Clear filters</button>}
            />
          ) : (
            <EmptyState
              icon={ReceiptText}
              title="No invoices yet"
              description="Set up a fee structure for a class, then generate its invoices for the month."
              action={<button type="button" className="btn btn-primary" onClick={() => setModal({ type: 'structure' })}>Set up fee structure</button>}
            />
          )
        ) : (
          <div className={list.loading ? 'opacity-60 transition-opacity' : undefined} aria-busy={list.loading}>
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">Invoice</th>
                    <th scope="col">Student</th>
                    <th scope="col">Due date</th>
                    <th scope="col" className="text-right">Total</th>
                    <th scope="col" className="text-right">Paid</th>
                    <th scope="col" className="text-right">Balance</th>
                    <th scope="col">Status</th>
                    <th scope="col"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {fees.map((fee) => (
                    <tr key={fee._id}>
                      <td>
                        <span className="block font-medium">{fee.title}</span>
                        <span className="block text-[13px] text-ink-muted">{fee.invoiceNumber}</span>
                      </td>
                      <td>
                        <span className="block">{fee.student ? fee.student.fullName : '-'}</span>
                        <span className="block text-[13px] text-ink-muted">{classLabel(fee.class)}</span>
                      </td>
                      <td className={cn('whitespace-nowrap', fee.isOverdue && 'font-medium text-margin-700')}>
                        {formatDate(fee.dueDate)}
                        {fee.isOverdue && <span className="block text-[13px] font-normal">Overdue</span>}
                      </td>
                      <td className="text-right">{formatCurrency(fee.netAmount)}</td>
                      <td className="text-right">{formatCurrency(fee.amountPaid)}</td>
                      <td className={cn('text-right font-medium', fee.balance > 0 && 'text-ink')}>{formatCurrency(fee.balance)}</td>
                      <td><StatusBadge status={fee.status} /></td>
                      <td>
                        <div className="flex justify-end gap-1">
                          {fee.balance > 0 && (
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModal({ type: 'pay', fee })} aria-label={`Collect payment for ${fee.student ? fee.student.fullName : 'student'}, ${fee.title}`}>Collect</button>
                          )}
                          <button type="button" className="btn btn-ghost btn-sm px-2" onClick={() => setModal({ type: 'details', id: fee._id })} aria-label={`View invoice ${fee.invoiceNumber}`} title="View invoice">
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={list.data.pagination} onPage={setPage} noun="invoices" />
          </div>
        )}
      </div>

      {modal && modal.type === 'details' && <FeeDetailsModal feeId={modal.id} onClose={close} onChanged={refresh} />}
      {modal && modal.type === 'pay' && <PaymentModal fee={modal.fee} onClose={close} onPaid={() => { close(); refresh(); }} />}
      {modal && modal.type === 'generate' && (
        <GenerateFeesModal
          classes={activeClasses}
          onClose={close}
          onDone={() => { close(); refresh(); }}
          onNeedStructure={(classId) => setModal({ type: 'structure', classId })}
        />
      )}
      {modal && modal.type === 'structure' && (
        <FeeStructureModal classes={activeClasses} initialClassId={modal.classId} onClose={close} onSaved={close} />
      )}
      {modal && modal.type === 'invoice' && <InvoiceModal classes={activeClasses} onClose={close} onCreated={() => { close(); refresh(); }} />}
    </>
  );
}
