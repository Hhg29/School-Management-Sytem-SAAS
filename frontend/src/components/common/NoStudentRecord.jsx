import { UserX } from 'lucide-react';
import EmptyState from './EmptyState.jsx';

// Shown when a student login has no student record behind it
export default function NoStudentRecord() {
  return (
    <div className="panel">
      <EmptyState icon={UserX} title="Your account is not linked to a student" description="Ask the school office to link your login to your child's record." />
    </div>
  );
}
