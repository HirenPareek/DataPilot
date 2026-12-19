import PageTitle from '../components/PageTitle';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { Users, UserPlus } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export default function SettingsTeamPage() {
  const { user, isAdmin } = useAuth();

  return (
    <>
      <PageTitle title="Team" description="Manage team members and invitations" />
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Team</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Invite and manage team members</p>
        </div>
        {isAdmin && (
          <Button>
            <UserPlus className="h-4 w-4" />
            Invite member
          </Button>
        )}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 mb-6">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Members</h2>
        </div>
        <div className="divide-y divide-gray-200 dark:divide-gray-800">
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-600 text-white text-xs font-semibold">
                {user?.name?.split(' ').map((n) => n[0]).join('').slice(0, 2)}
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">{user?.name} (you)</p>
                <p className="text-xs text-gray-500">{user?.email}</p>
              </div>
            </div>
            <span className="rounded-full bg-primary-100 px-2.5 py-0.5 text-xs font-medium text-primary-700 dark:bg-primary-950 dark:text-primary-300 capitalize">
              {user?.role?.toLowerCase()}
            </span>
          </div>
        </div>
      </div>

      <EmptyState
        icon={Users}
        title="No pending invitations"
        description="Invite teammates by email to collaborate on dashboards and reports."
        action={isAdmin ? <Button><UserPlus className="h-4 w-4" /> Invite member</Button> : null}
      />
    </>
  );
}
