const STATUS = {
  active: ['badge-green', 'Active'],
  inactive: ['badge-gray', 'Inactive'],
  on_leave: ['badge-amber', 'On leave'],
  published: ['badge-green', 'Published'],
  hidden: ['badge-gray', 'Not published'],
  graduated: ['badge-blue', 'Graduated'],
  transferred: ['badge-amber', 'Transferred'],
  paid: ['badge-green', 'Paid'],
  partial: ['badge-amber', 'Partly paid'],
  unpaid: ['badge-red', 'Unpaid'],
  pass: ['badge-green', 'Pass'],
  fail: ['badge-red', 'Fail'],
  present: ['badge-green', 'Present'],
  late: ['badge-amber', 'Late'],
  absent: ['badge-red', 'Absent'],
};

export default function StatusBadge({ status }) {
  const [style, label] = STATUS[status] || ['badge-gray', status];
  return <span className={`badge ${style}`}>{label}</span>;
}
