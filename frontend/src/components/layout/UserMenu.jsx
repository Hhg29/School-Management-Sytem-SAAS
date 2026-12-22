import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, LogOut, UserRound } from 'lucide-react';
import useAuth from '../../hooks/useAuth.js';
import useLogout from '../../hooks/useLogout.js';
import useClickOutside from '../../hooks/useClickOutside.js';
import Avatar from '../common/Avatar.jsx';
import { ROLE_LABELS } from '../../config/roles.js';
import { cn } from '../../utils/cn.js';

export default function UserMenu() {
  const { user } = useAuth();
  const logout = useLogout();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);

  useClickOutside(ref, close, open);

  const itemClass = 'flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-ink-soft hover:bg-paper hover:text-ink';

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-paper"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
      >
        <Avatar name={user.name} size="sm" />
        <span className="hidden max-w-[10rem] truncate text-sm font-medium sm:block">{user.name}</span>
        <ChevronDown className={cn('h-4 w-4 text-ink-muted transition-transform motion-reduce:transition-none', open && 'rotate-180')} aria-hidden="true" />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-lg border border-rule bg-white shadow-pop">
          <div className="border-b border-rule px-3 py-3">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-[13px] text-ink-muted">{user.email}</p>
            <span className="badge badge-blue mt-2">{ROLE_LABELS[user.role]}</span>
          </div>
          <Link to="/profile" role="menuitem" className={itemClass} onClick={close}>
            <UserRound className="h-4 w-4" aria-hidden="true" />
            My profile
          </Link>
          <button type="button" role="menuitem" className={cn(itemClass, 'border-t border-rule')} onClick={logout}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
