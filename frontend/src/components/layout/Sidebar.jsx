import { NavLink } from 'react-router-dom';
import { LogOut, X } from 'lucide-react';
import useAuth from '../../hooks/useAuth.js';
import useLogout from '../../hooks/useLogout.js';
import Avatar from '../common/Avatar.jsx';
import { NAVIGATION } from '../../config/navigation.js';
import { ROLE_LABELS } from '../../config/roles.js';
import { APP } from '../../config/app.js';
import { cn } from '../../utils/cn.js';

const linkClass = ({ isActive }) =>
  cn(
    'relative flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
    isActive ? 'bg-white/10 text-white' : 'text-white/70 hover:bg-white/5 hover:text-white'
  );

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();
  const logout = useLogout();
  const sections = NAVIGATION[user.role] || [];

  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-30 bg-ink/40 transition-opacity motion-reduce:transition-none lg:hidden print:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        id="sidebar"
        aria-label="Sidebar"
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-cover-900 text-white print:hidden',
          'transition-[transform,visibility] duration-200 motion-reduce:transition-none lg:visible lg:translate-x-0',
          open ? 'visible translate-x-0' : 'invisible -translate-x-full'
        )}
      >
        <div className="flex h-16 shrink-0 items-center gap-3 px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-highlighter-400 font-display text-base font-bold text-cover-900">
            {APP.schoolName.charAt(0)}
          </span>
          <span className="min-w-0 flex-1 truncate font-display text-base font-semibold">{APP.schoolName}</span>
          <button type="button" onClick={onClose} className="rounded-md p-1 text-white/70 hover:bg-white/10 hover:text-white lg:hidden" aria-label="Close navigation">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 pb-4">
          {sections.map((section, index) => (
            <div key={section.label || index}>
              {section.label && <p className="px-3 pb-1 pt-5 text-xs font-medium text-white/50">{section.label}</p>}
              <ul className={cn('space-y-0.5', !section.label && 'pt-2')}>
                {section.items.map(({ to, label, icon: Icon }) => (
                  <li key={to}>
                    <NavLink to={to} className={linkClass}>
                      {({ isActive }) => (
                        <>
                          {isActive && <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-highlighter-400" aria-hidden="true" />}
                          <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                          <span className="truncate">{label}</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/10 p-3">
          <div className="flex items-center gap-3 rounded-md px-2 py-2">
            <Avatar name={user.name} onDark />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-white/60">{ROLE_LABELS[user.role]}</p>
            </div>
            <button type="button" onClick={logout} className="rounded-md p-2 text-white/70 hover:bg-white/10 hover:text-white" aria-label="Sign out" title="Sign out">
              <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
