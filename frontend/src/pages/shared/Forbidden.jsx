import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import useAuth from '../../hooks/useAuth.js';
import { getHomePath } from '../../config/roles.js';

export default function Forbidden() {
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-6">
      <div className="panel max-w-md p-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-margin-50 text-margin-600">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-xl">You don't have access to this page</h1>
        <p className="mt-2 text-sm text-ink-muted">
          This page belongs to a different role. If you think this is a mistake, ask the school office to check your account.
        </p>
        <Link to={user ? getHomePath(user.role) : '/login'} className="btn btn-primary mt-6">
          Go to my dashboard
        </Link>
      </div>
    </div>
  );
}
