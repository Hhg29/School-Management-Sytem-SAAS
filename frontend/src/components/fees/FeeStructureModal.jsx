import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal.jsx';
import Field from '../common/Field.jsx';
import Select from '../common/Select.jsx';
import Spinner from '../common/Spinner.jsx';
import ItemsEditor, { cleanItems, validateItems } from './ItemsEditor.jsx';
import useFetch from '../../hooks/useFetch.js';
import { feeService } from '../../services/feeService.js';
import { classOptions } from '../../utils/options.js';

const blankItems = () => [{ title: 'Tuition', amount: '', frequency: 'monthly' }];

export default function FeeStructureModal({ classes, initialClassId, onClose, onSaved }) {
  const [classId, setClassId] = useState(initialClassId || (classes[0] && classes[0]._id) || '');
  const [items, setItems] = useState(blankItems());
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState('');
  const [itemsError, setItemsError] = useState('');
  const [saving, setSaving] = useState(false);

  const existing = useFetch(() => feeService.structures({ class: classId }), [classId], { enabled: Boolean(classId) });
  const structure = existing.data && existing.data.data[0];
  const selectedClass = classes.find((c) => c._id === classId);

  // Show the saved structure of the chosen class, or a blank one
  useEffect(() => {
    if (!existing.data) return;
    if (structure) {
      setItems(structure.items.map((i) => ({ title: i.title, amount: String(i.amount), frequency: i.frequency })));
      setIsActive(structure.isActive);
    } else {
      setItems(blankItems());
      setIsActive(true);
    }
  }, [existing.data, structure]);

  const onSubmit = async (event) => {
    event.preventDefault();
    const problem = validateItems(items);
    if (problem) {
      setItemsError(problem);
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = { items: cleanItems(items, true), isActive };
      if (structure) await feeService.updateStructure(structure._id, payload);
      else await feeService.createStructure({ class: classId, ...payload });
      toast.success('Fee structure saved');
      onSaved(classId);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!saving}
      size="lg"
      title="Fee structure"
      description="What each student of a class is charged. Invoices are generated from this."
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="structure-form" className="btn btn-primary" disabled={saving || existing.loading || !classId}>
            {saving && <Spinner />}
            Save structure
          </button>
        </>
      }
    >
      <form id="structure-form" onSubmit={onSubmit} noValidate className="space-y-5">
        {error && <div role="alert" className="rounded-md border border-margin-200 bg-margin-50 px-3 py-2.5 text-sm text-margin-700">{error}</div>}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Class" htmlFor="structure-class" hint={selectedClass ? `Academic year ${selectedClass.academicYear}` : undefined}>
            <Select id="structure-class" value={classId} onChange={(e) => setClassId(e.target.value)} options={classOptions(classes)} />
          </Field>
          <p className="self-end pb-2 text-sm text-ink-muted">
            {existing.loading ? 'Loading saved structure' : structure ? 'Editing the saved structure for this class.' : 'This class has no fee structure yet.'}
          </p>
        </div>

        <div>
          <p className="label">Fee items</p>
          <ItemsEditor items={items} onChange={(next) => { setItems(next); setItemsError(''); }} withFrequency error={itemsError} />
        </div>

        <label className="flex items-start gap-2.5 text-sm">
          <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-rule text-brand-600" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
          <span>
            <span className="font-medium">Use this structure for new invoices</span>
            <span className="block text-[13px] text-ink-muted">Turn off to stop generating invoices for this class. Existing invoices are not affected.</span>
          </span>
        </label>
      </form>
    </Modal>
  );
}
