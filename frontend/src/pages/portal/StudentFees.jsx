import { useState } from 'react';
import { Eye, ReceiptText } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import LoadingBlock from '../../components/common/LoadingBlock.jsx';
import NoStudentRecord from '../../components/common/NoStudentRecord.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import FeeDetailsModal from '../../components/fees/FeeDetailsModal.jsx';
import useAuth from '../../hooks/useAuth.js';
import useFetch from '../../hooks/useFetch.js';
import { feeService } from '../../services/feeService.js';
import { formatCurrency, formatDate } from '../../utils/format.js';
import { cn } from '../../utils/cn.js';

export default function StudentFees() {
  const { profile } = useAuth();
  const [viewing, setViewing] = useState(null);
  const { data, error, reload } = useFetch(() => feeService.list({ limit: 100 }), [], { enabled: Boolean(profile) });

  if (!profile) return <><PageHeader title="Fees" /><NoStudentRecord /></>;

  const fees = (data && data.data) || [];
  const owed = fees.reduce((sum, f) => sum + f.balance, 0);
  const overdue = fees.filter((f) => f.isOverdue);

  return (
    <>
      <PageHeader title="Fees" description="Your invoices and what has been paid. Fees are paid at the school office." />

      {data && fees.length > 0 && (
        <section aria-label="Fee totals" className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-rule bg-rule">
          <div className="bg-white px-5 py-4">
            <p className="text-sm text-ink-muted">Still to pay</p>
            <p className={cn('mt-1 font-display text-2xl font-semibold tabular-nums', overdue.length > 0 && 'text-margin-700')}>{formatCurrency(owed)}</p>
          </div>
          <div className="bg-white px-5 py-4">
            <p className="text-sm text-ink-muted">Overdue invoices</p>
            <p className={cn('mt-1 font-display text-2xl font-semibold tabular-nums', overdue.length > 0 && 'text-margin-700')}>{overdue.length}</p>
          </div>
        </section>
      )}

      <div className="panel">
        {!data && error ? (
          <div className="p-4"><ErrorState error={error} onRetry={reload} /></div>
        ) : !data ? (
          <LoadingBlock />
        ) : fees.length === 0 ? (
          <EmptyState icon={ReceiptText} title="No invoices yet" description="Fee invoices from the school appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Invoice</th>
                  <th scope="col">Due date</th>
                  <th scope="col" className="text-right">Total</th>
                  <th scope="col" className="text-right">Paid</th>
                  <th scope="col" className="text-right">Balance</th>
                  <th scope="col">Status</th>
                  <th scope="col"><span className="sr-only">Details</span></th>
                </tr>
              </thead>
              <tbody>
                {fees.map((fee) => (
                  <tr key={fee._id}>
                    <td>
                      <span className="block font-medium">{fee.title}</span>
                      <span className="block text-[13px] text-ink-muted">{fee.invoiceNumber}</span>
                    </td>
                    <td className={cn('whitespace-nowrap', fee.isOverdue && 'font-medium text-margin-700')}>
                      {formatDate(fee.dueDate)}
                      {fee.isOverdue && <span className="block text-[13px] font-normal">Overdue</span>}
                    </td>
                    <td className="text-right">{formatCurrency(fee.netAmount)}</td>
                    <td className="text-right">{formatCurrency(fee.amountPaid)}</td>
                    <td className="text-right font-medium">{formatCurrency(fee.balance)}</td>
                    <td><StatusBadge status={fee.status} /></td>
                    <td className="text-right">
                      <button type="button" className="btn btn-ghost btn-sm px-2" onClick={() => setViewing(fee._id)} aria-label={`View invoice ${fee.invoiceNumber}`} title="View invoice"><Eye className="h-4 w-4" aria-hidden="true" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {viewing && <FeeDetailsModal feeId={viewing} readOnly onClose={() => setViewing(null)} />}
    </>
  );
}
