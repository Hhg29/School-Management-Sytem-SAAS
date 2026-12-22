import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal.jsx';
import Field from '../common/Field.jsx';
import Select from '../common/Select.jsx';
import Spinner from '../common/Spinner.jsx';
import { feeService } from '../../services/feeService.js';
import { PAYMENT_METHODS } from '../../config/constants.js';
import { formatCurrency, toInputDate } from '../../utils/format.js';
import { cn } from '../../utils/cn.js';

export default function PaymentModal({ fee, onClose, onPaid }) {
  const [form, setForm] = useState({ amount: String(fee.balance), method: 'cash', paidOn: toInputDate(), reference: '', note: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    const amount = Number(form.amount);
    const problems = {};
    if (!(amount > 0)) problems.amount = 'Enter an amount greater than 0';
    else if (amount > fee.balance) problems.amount = `This is more than the ${formatCurrency(fee.balance)} still owed`;
    if (!form.paidOn) problems.paidOn = 'Choose the payment date';
    if (Object.keys(problems).length) {
      setErrors(problems);
      return;
    }

    setSaving(true);
    setError('');
    try {
      await feeService.pay(fee._id, {
        amount,
        method: form.method,
        paidOn: form.paidOn,
        reference: form.reference.trim() || undefined,
        note: form.note.trim() || undefined,
      });
      toast.success(`Payment of ${formatCurrency(amount)} recorded`);
      onPaid();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  const studentName = fee.student && fee.student.fullName;

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!saving}
      size="sm"
      title="Record payment"
      description={`${studentName || 'Student'}, ${fee.title}`}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="payment-form" className="btn btn-primary" disabled={saving}>
            {saving && <Spinner />}
            Record payment
          </button>
        </>
      }
    >
      <form id="payment-form" onSubmit={onSubmit} noValidate className="space-y-4">
        {error && <div role="alert" className="rounded-md border border-margin-200 bg-margin-50 px-3 py-2.5 text-sm text-margin-700">{error}</div>}

        <dl className="grid grid-cols-2 gap-4 rounded-md bg-paper px-4 py-3 text-sm">
          <div><dt className="text-ink-muted">Invoice total</dt><dd className="font-semibold">{formatCurrency(fee.netAmount)}</dd></div>
          <div><dt className="text-ink-muted">Still owed</dt><dd className="font-semibold">{formatCurrency(fee.balance)}</dd></div>
        </dl>

        <Field label="Amount received" htmlFor="pay-amount" error={errors.amount}>
          <input id="pay-amount" type="number" min="0" step="any" inputMode="decimal" className={cn('input', errors.amount && 'input-error')} value={form.amount} onChange={set('amount')} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Method" htmlFor="pay-method">
            <Select id="pay-method" value={form.method} onChange={set('method')} options={PAYMENT_METHODS} />
          </Field>
          <Field label="Date received" htmlFor="pay-date" error={errors.paidOn}>
            <input id="pay-date" type="date" className={cn('input', errors.paidOn && 'input-error')} value={form.paidOn} max={toInputDate()} onChange={set('paidOn')} />
          </Field>
        </div>
        <Field label="Reference" htmlFor="pay-ref" optional hint="Cheque number or bank transaction ID.">
          <input id="pay-ref" className="input" value={form.reference} onChange={set('reference')} maxLength={100} />
        </Field>
        <Field label="Note" htmlFor="pay-note" optional>
          <input id="pay-note" className="input" value={form.note} onChange={set('note')} maxLength={200} />
        </Field>
      </form>
    </Modal>
  );
}
