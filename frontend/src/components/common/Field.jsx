// Label + control + error/hint. Required is the default; mark exceptions with `optional`.
export default function Field({ label, htmlFor, error, hint, optional = false, className, children }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="label">
        {label}
        {optional && <span className="font-normal text-ink-faint"> (optional)</span>}
      </label>
      {children}
      {error ? <p className="field-error">{error}</p> : hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}
