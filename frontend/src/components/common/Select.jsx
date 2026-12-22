import { cn } from '../../utils/cn.js';

export default function Select({ options, placeholder, error, className, ...props }) {
  return (
    <select className={cn('input', error && 'input-error', className)} aria-invalid={Boolean(error)} {...props}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((option) => (
        <option key={option.value} value={option.value}>{option.label}</option>
      ))}
    </select>
  );
}
