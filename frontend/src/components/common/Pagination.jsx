import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../utils/cn.js';

// 1 ... 4 5 6 ... 12
const pageList = (page, pages) => {
  const wanted = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const sorted = [...wanted].sort((a, b) => a - b);
  const out = [];
  sorted.forEach((n, i) => {
    if (i && n - sorted[i - 1] > 1) out.push('gap');
    out.push(n);
  });
  return out;
};

export default function Pagination({ pagination, onPage, noun = 'results' }) {
  if (!pagination || pagination.total === 0) return null;
  const { page, pages, total, limit } = pagination;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule px-4 py-3 text-sm">
      <p className="text-ink-muted">Showing {from} to {to} of {total} {noun}</p>
      {pages > 1 && (
        <nav aria-label="Pagination" className="flex items-center gap-1">
          <button type="button" className="btn btn-ghost btn-sm px-2" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          {pageList(page, pages).map((item, index) =>
            item === 'gap' ? (
              <span key={`gap-${index}`} className="px-1 text-ink-faint" aria-hidden="true">...</span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => onPage(item)}
                aria-current={item === page ? 'page' : undefined}
                aria-label={`Page ${item}`}
                className={cn('h-8 min-w-8 rounded-md px-2 text-[13px] font-semibold', item === page ? 'bg-brand-600 text-white' : 'text-ink-soft hover:bg-brand-50')}
              >
                {item}
              </button>
            )
          )}
          <button type="button" className="btn btn-ghost btn-sm px-2" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page">
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}
