import { Menu } from 'lucide-react';
import UserMenu from './UserMenu.jsx';
import { APP } from '../../config/app.js';

const todayLabel = () =>
  new Intl.DateTimeFormat(APP.locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());

export default function Topbar({ onMenu, menuOpen }) {
  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-rule bg-white px-4 sm:px-6 lg:px-8 print:hidden">
      <button type="button" onClick={onMenu} className="btn btn-ghost -ml-2 px-2 lg:hidden" aria-label="Open navigation" aria-expanded={menuOpen} aria-controls="sidebar">
        <Menu className="h-5 w-5" aria-hidden="true" />
      </button>
      <p className="truncate font-display text-base font-semibold lg:hidden">{APP.schoolName}</p>
      <p className="hidden text-sm text-ink-muted lg:block">{todayLabel()}</p>
      <div className="ml-auto">
        <UserMenu />
      </div>
    </header>
  );
}
