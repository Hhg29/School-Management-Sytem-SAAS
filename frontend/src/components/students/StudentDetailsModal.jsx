import Modal from '../common/Modal.jsx';
import StatusBadge from '../common/StatusBadge.jsx';
import Avatar from '../common/Avatar.jsx';
import { formatDate } from '../../utils/format.js';
import { classLabel } from '../../utils/options.js';

const titleCase = (value) => (value ? value.charAt(0).toUpperCase() + value.slice(1) : '-');

function Group({ title, rows }) {
  return (
    <section>
      <h3 className="mb-2 text-base">{title}</h3>
      <dl className="grid grid-cols-[9rem_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
        {rows.map(([term, value]) => (
          <div key={term} className="contents">
            <dt className="text-ink-muted">{term}</dt>
            <dd className="font-medium">{value || '-'}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function StudentDetailsModal({ student, canManage, onClose, onEdit }) {
  const address = student.address ? [student.address.street, student.address.city, student.address.state].filter(Boolean).join(', ') : '';
  const g = student.guardian || {};

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      title="Student details"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Close</button>
          {canManage && <button type="button" className="btn btn-primary" onClick={() => onEdit(student)}>Edit student</button>}
        </>
      }
    >
      <div className="mb-6 flex items-center gap-4">
        <Avatar name={student.fullName} size="lg" />
        <div>
          <p className="font-display text-xl font-semibold">{student.fullName}</p>
          <div className="mt-1 flex items-center gap-2 text-sm text-ink-muted">
            <span>{student.admissionNumber}</span>
            <StatusBadge status={student.status} />
          </div>
        </div>
      </div>
      <div className="space-y-6">
        <Group title="Student" rows={[
          ['Class', classLabel(student.class)],
          ['Roll number', student.rollNumber],
          ['Gender', titleCase(student.gender)],
          ['Date of birth', formatDate(student.dateOfBirth)],
          ['Blood group', student.bloodGroup],
          ['Admitted on', formatDate(student.admissionDate)],
        ]} />
        <Group title="Guardian" rows={[
          ['Name', g.name ? `${g.name} (${titleCase(g.relation)})` : ''],
          ['Phone', g.phone],
          ['Alternate phone', g.alternatePhone],
          ['Email', g.email],
          ['Occupation', g.occupation],
        ]} />
        <Group title="Contact and login" rows={[
          ['Address', address],
          ['Portal login', student.user ? student.user.email : 'No login created'],
        ]} />
      </div>
    </Modal>
  );
}
