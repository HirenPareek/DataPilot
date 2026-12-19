import { Link } from 'react-router-dom';
import PageTitle from '../components/PageTitle';
import Button from '../components/ui/Button';
import { useAuthStore } from '../store/authStore';

export default function NotFoundPage() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-gray-50 dark:bg-gray-950">
      <PageTitle title="Page Not Found" />
      <div className="text-center">
        <h1 className="text-6xl font-bold text-primary-600 mb-4">404</h1>
        <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">Page not found</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-8">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <Link to={isAuthenticated ? '/dashboard' : '/'}>
          <Button>{isAuthenticated ? 'Back to Dashboard' : 'Go home'}</Button>
        </Link>
      </div>
    </div>
  );
}
