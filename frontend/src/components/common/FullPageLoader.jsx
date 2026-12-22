import Spinner from './Spinner.jsx';

export default function FullPageLoader({ label = 'Loading' }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper" role="status" aria-live="polite">
      <div className="flex items-center gap-3 text-ink-muted">
        <Spinner className="h-5 w-5 text-brand-600" />
        <span className="text-sm">{label}</span>
      </div>
    </div>
  );
}
