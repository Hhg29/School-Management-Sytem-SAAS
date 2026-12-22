import { AlertCircle } from 'lucide-react';

export default function ErrorState({ error, onRetry, title = 'Could not load this page' }) {
  return (
    <div role="alert" className="panel flex flex-col items-center px-6 py-12 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-margin-50 text-margin-600">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="mt-4 font-display text-lg font-semibold">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-ink-muted">{(error && error.message) || 'Something went wrong.'}</p>
      {onRetry && <button type="button" className="btn btn-secondary mt-5" onClick={onRetry}>Try again</button>}
    </div>
  );
}
