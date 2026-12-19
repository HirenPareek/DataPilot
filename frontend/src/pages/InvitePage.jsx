import { useParams, Link } from 'react-router-dom';
import PageTitle from '../components/PageTitle';
import Logo from '../components/ui/Logo';
import Button from '../components/ui/Button';
import { Users } from 'lucide-react';

export default function InvitePage() {
  const { token } = useParams();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 bg-gray-50 dark:bg-gray-950">
      <PageTitle title="Accept Invitation" description="Join a team on DataPilot" />
      <div className="mb-8"><Logo /></div>
      <div className="max-w-md w-full rounded-xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 dark:bg-primary-950">
          <Users className="h-7 w-7 text-primary-600" />
        </div>
        <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Team invitation</h1>
        <p className="text-gray-600 dark:text-gray-400 mb-6 text-sm">
          You&apos;ve been invited to join a team on DataPilot. Team invite acceptance will be wired up in Phase 10.
        </p>
        <Link to="/signup">
          <Button className="w-full">Create account to accept</Button>
        </Link>
        <p className="mt-4 text-xs text-gray-400">Token: {token?.slice(0, 12)}...</p>
      </div>
    </div>
  );
}
