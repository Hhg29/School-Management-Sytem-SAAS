import { useState } from 'react';
import toast from 'react-hot-toast';
import { Trash2 } from 'lucide-react';
import Modal from '../common/Modal.jsx';
import ConfirmDialog from '../common/ConfirmDialog.jsx';
import ErrorState from '../common/ErrorState.jsx';
import Spinner from '../common/Spinner.jsx';
import StatusBadge from '../common/StatusBadge.jsx';
import PaymentModal from './PaymentModal.jsx';
import useFetch from '../../hooks/useFetch.js';
import { feeService } from '../../services/feeService.js';
import { PAYMENT_METHODS } from '../../config/constants.js';
import { formatCurrency, formatDate } from '../../utils/format.js';
import { classLabel } from '../../utils/options.js';
import { cn } from '../../utils/cn.js';

const methodLabel = (value) => (PAYMENT_METHODS.find((m) => m.value === value) || {}).label || value;

export default function FeeDetailsModal({ feeId, onClose, onChanged = () => {}, readOnly = false }) {
  const { data, error, reload } = useFetch(() => feeService.get(feeId), [feeId]);
  const [paying, setPaying] = useState(false);
  const [voiding, setVoiding] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);

  const fee = data && data.data;

  const changed = () => {
    reload();
    onChanged();
  };

  const voidPayment = async () => {
    setBusy(true);
    try {
      await feeService.voidPayment(feeId, voiding._id);
      toast.success('Payment voided');
      setVoiding(null);
      changed();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const deleteInvoice = async () => {
    setBusy(true);
    try {
      await feeService.remove(feeId);
      toast.success('Invoice deleted');
      onChanged();
      onClose();
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  };

  return (
    <>
      <Modal
        open
        onClose={onClose}
        size="lg"
        title={fee ? fee.title : 'Invoice'}
        description={fee ? fee.invoiceNumber : undefined}
        footer={
          fee && readOnly ? (
            <button type="button" className="btn btn-secondary" onClick={onClose}>Close</button>
          ) : fee && (
            <>
              {fee.payments.length === 0 && (
                <button type="button" className="btn btn-ghost mr-auto text-margin-700 hover:bg-margin-50" onClick={() => setDeleting(true)}>
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete invoice
                </button>
              )}
              <button type="button" className="btn btn-secondary" onClick={onClose}>Close</button>
              {fee.balance > 0 && <button type="button" className="btn btn-primary" onClick={() => setPaying(true)}>Record payment</button>}
            </>
          )
        }
      >
        {!fee && error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !fee ? (
          <div className="flex justify-center py-12" role="status"><Spinner className="h-5 w-5 text-brand-600" /></div>
        ) : (
          <div className="space-y-6">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
              <div><dt className="text-ink-muted">Student</dt><dd className="font-medium">{fee.student.fullName}</dd><dd className="text-[13px] text-ink-muted">{fee.student.admissionNumber}</dd></div>
              <div><dt className="text-ink-muted">Class</dt><dd className="font-medium">{classLabel(fee.class)}</dd></div>
              <div><dt className="text-ink-muted">Due date</dt><dd className={cn('font-medium', fee.isOverdue && 'text-margin-600')}>{formatDate(fee.dueDate)}</dd></div>
              <div><dt className="text-ink-muted">Status</dt><dd className="mt-0.5"><StatusBadge status={fee.status} />{fee.isOverdue && <span className="badge badge-red ml-1.5">Overdue</span>}</dd></div>
            </dl>

            <section>
              <h3 className="mb-2 text-base">Charges</h3>
              <div className="overflow-x-auto rounded-lg border border-rule">
                <table className="table">
                  <thead><tr><th scope="col">Item</th><th scope="col" className="text-right">Amount</th></tr></thead>
                  <tbody>
                    {fee.items.map((item, index) => (
                      <tr key={index}><td>{item.title}</td><td className="text-right">{formatCurrency(item.amount)}</td></tr>
                    ))}
                    {fee.discount > 0 && <tr><td className="text-ink-muted">Discount</td><td className="text-right">-{formatCurrency(fee.discount)}</td></tr>}
                    {fee.fine > 0 && <tr><td className="text-ink-muted">Fine</td><td className="text-right">{formatCurrency(fee.fine)}</td></tr>}
                    <tr className="font-semibold"><td>Total</td><td className="text-right">{formatCurrency(fee.netAmount)}</td></tr>
                    <tr><td className="text-ink-muted">Paid so far</td><td className="text-right">{formatCurrency(fee.amountPaid)}</td></tr>
                    <tr className="font-semibold"><td>Balance</td><td className={cn('text-right', fee.balance > 0 && 'text-margin-700')}>{formatCurrency(fee.balance)}</td></tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <h3 className="mb-2 text-base">Payments</h3>
              {fee.payments.length === 0 ? (
                <p className="text-sm text-ink-muted">No payments have been recorded for this invoice.</p>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-rule">
                  <table className="table">
                    <thead>
                      <tr><th scope="col">Date</th><th scope="col">Method</th><th scope="col">Reference</th><th scope="col">Received by</th><th scope="col" className="text-right">Amount</th>{!readOnly && <th scope="col"><span className="sr-only">Actions</span></th>}</tr>
                    </thead>
                    <tbody>
                      {fee.payments.map((payment) => (
                        <tr key={payment._id}>
                          <td>{formatDate(payment.paidOn)}</td>
                          <td>{methodLabel(payment.method)}</td>
                          <td className="text-ink-muted">{payment.reference || '-'}</td>
                          <td className="text-ink-muted">{payment.receivedBy ? payment.receivedBy.name : '-'}</td>
                          <td className="text-right font-medium">{formatCurrency(payment.amount)}</td>
                          {!readOnly && (
                            <td className="text-right">
                              <button type="button" className="btn btn-ghost btn-sm text-margin-700 hover:bg-margin-50" onClick={() => setVoiding(payment)} aria-label={`Void payment of ${formatCurrency(payment.amount)}`}>Void</button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}
      </Modal>

      {paying && fee && <PaymentModal fee={fee} onClose={() => setPaying(false)} onPaid={() => { setPaying(false); changed(); }} />}

      <ConfirmDialog
        open={Boolean(voiding)}
        danger
        loading={busy}
        title="Void this payment?"
        confirmLabel="Void payment"
        message={voiding && `The ${formatCurrency(voiding.amount)} payment is removed and the invoice balance goes back up. Do this only to correct a mistake.`}
        onCancel={() => setVoiding(null)}
        onConfirm={voidPayment}
      />
      <ConfirmDialog
        open={deleting}
        danger
        loading={busy}
        title="Delete this invoice?"
        confirmLabel="Delete invoice"
        message="The invoice is removed permanently. It has no payments recorded."
        onCancel={() => setDeleting(false)}
        onConfirm={deleteInvoice}
      />
    </>
  );
}
