import { Link } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';
import useAuth from '../../hooks/useAuth.js';
import { getHomePath } from '../../config/roles.js';

export default function NotFound() {
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-6">
      <div className="panel max-w-md p-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <FileQuestion className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-xl">Page not found</h1>
        <p className="mt-2 text-sm text-ink-muted">The address may be mistyped, or the page may have moved.</p>
        <Link to={user ? getHomePath(user.role) : '/login'} className="btn btn-primary mt-6">
          {user ? 'Go to my dashboard' : 'Go to sign in'}
        </Link>
      </div>
    </div>
  );
}
