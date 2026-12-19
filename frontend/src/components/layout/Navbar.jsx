import { Menu } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import NotificationBell from './NotificationBell';
import UserMenu from './UserMenu';

export default function Navbar({ onMenuClick }) {
  const organization = useAuthStore((s) => s.organization);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-4 dark:border-gray-800 dark:bg-gray-900 lg:px-6">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 lg:hidden dark:hover:bg-gray-800"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white truncate max-w-[200px] sm:max-w-none">
            {organization?.name || ''}
          </h2>
          {organization?.plan && (
            <p className="text-xs text-gray-500 capitalize hidden sm:block">
              {organization.plan.toLowerCase()} plan
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 sm:gap-2">
        <NotificationBell />
        <UserMenu />
      </div>
    </header>
  );
}
