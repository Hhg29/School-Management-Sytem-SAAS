import Spinner from './Spinner.jsx';

export default function LoadingBlock({ label = 'Loading' }) {
  return (
    <div className="flex justify-center py-16" role="status" aria-label={label}>
      <Spinner className="h-5 w-5 text-brand-600" />
    </div>
  );
}
