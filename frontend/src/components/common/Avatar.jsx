import { cn } from '../../utils/cn.js';
import { getInitials } from '../../utils/format.js';

const SIZES = { sm: 'h-8 w-8 text-xs', md: 'h-9 w-9 text-sm', lg: 'h-12 w-12 text-base' };

export default function Avatar({ name, size = 'md', className, onDark = false }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold',
        onDark ? 'bg-highlighter-400 text-cover-900' : 'bg-brand-100 text-brand-800',
        SIZES[size],
        className
      )}
    >
      {getInitials(name)}
    </span>
  );
}
