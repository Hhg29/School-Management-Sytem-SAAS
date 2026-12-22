import { Plus, Trash2 } from 'lucide-react';
import Select from '../common/Select.jsx';
import { FEE_FREQUENCIES } from '../../config/constants.js';
import { formatCurrency } from '../../utils/format.js';
import { cn } from '../../utils/cn.js';

// Editable list of { title, amount[, frequency] } rows used by fee structures and invoices
export default function ItemsEditor({ items, onChange, withFrequency = false, error }) {
  const update = (index, field, value) => onChange(items.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  const remove = (index) => onChange(items.filter((_, i) => i !== index));
  const add = () => onChange([...items, { title: '', amount: '', ...(withFrequency ? { frequency: 'monthly' } : {}) }]);
  const total = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

  return (
    <div>
      <div className="space-y-2">
        {items.map((item, index) => (
          <div key={index} className={cn('grid items-center gap-2', withFrequency ? 'grid-cols-[minmax(0,1fr)_6.5rem_auto] sm:grid-cols-[minmax(0,1fr)_7rem_9.5rem_auto]' : 'grid-cols-[minmax(0,1fr)_7rem_auto]')}>
            <input className="input" placeholder="e.g. Tuition" aria-label={`Item ${index + 1} name`} value={item.title} onChange={(e) => update(index, 'title', e.target.value)} />
            <input className="input" type="number" min="0" step="any" inputMode="decimal" placeholder="Amount" aria-label={`Item ${index + 1} amount`} value={item.amount} onChange={(e) => update(index, 'amount', e.target.value)} />
            {withFrequency && (
              <Select className="col-span-2 sm:col-span-1 sm:col-start-3" aria-label={`Item ${index + 1} frequency`} value={item.frequency} onChange={(e) => update(index, 'frequency', e.target.value)} options={FEE_FREQUENCIES} />
            )}
            <button type="button" className="btn btn-ghost btn-sm px-2 hover:bg-margin-50 hover:text-margin-700 disabled:opacity-40" onClick={() => remove(index)} disabled={items.length === 1} aria-label={`Remove item ${index + 1}`}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
      {error && <p className="field-error">{error}</p>}
      <div className="mt-3 flex items-center justify-between">
        <button type="button" className="btn btn-secondary btn-sm" onClick={add}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add item
        </button>
        <p className="text-sm text-ink-muted">Total <span className="font-semibold text-ink">{formatCurrency(total)}</span></p>
      </div>
    </div>
  );
}

export const cleanItems = (items, withFrequency = false) =>
  items.map((item) => ({
    title: item.title.trim(),
    amount: Number(item.amount),
    ...(withFrequency ? { frequency: item.frequency } : {}),
  }));

export const validateItems = (items) => {
  if (!items.length) return 'Add at least one item';
  if (items.some((item) => !item.title.trim())) return 'Give every item a name';
  if (items.some((item) => item.amount === '' || !(Number(item.amount) >= 0))) return 'Enter an amount of 0 or more for every item';
  return '';
};
