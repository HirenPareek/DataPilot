import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import PageTitle from '../components/PageTitle';
import Logo from '../components/ui/Logo';
import Button from '../components/ui/Button';
import { Loader2, BarChart3, ArrowRight } from 'lucide-react';
import DashboardViewer from '../components/dashboard/DashboardViewer';
import { useParams } from 'react-router-dom';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export default function SharedDashboardPage() {
  const { shareToken } = useParams();
  const [dashboard, setDashboard] = useState(null);
  const [fileData, setFileData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Fetch shared dashboard metadata (public endpoint – no auth cookie needed)
        const dashRes = await fetch(`${API_BASE}/dashboards/shared/${shareToken}`);
        if (!dashRes.ok) {
          const errData = await dashRes.json().catch(() => ({}));
          throw new Error(errData.error || 'Failed to load shared dashboard');
        }
        const dash = await dashRes.json();
        setDashboard(dash);

        // Fetch file data via public endpoint
        const fileRes = await fetch(`${API_BASE}/files/shared/${shareToken}/data`);
        if (!fileRes.ok) {
          const errData = await fileRes.json().catch(() => ({}));
          throw new Error(errData.error || 'Failed to load dataset');
        }
        const fd = await fileRes.json();
        setFileData(fd);
      } catch (err) {
        console.error(err);
        setError(err.message || 'Could not load this shared dashboard');
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, [shareToken]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <PageTitle title="Shared Dashboard" description="View a shared DataPilot analytics dashboard" />

      {/* Branded header */}
      <header className="sticky top-0 z-40 border-b border-gray-200 dark:border-gray-800 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-3">
            <span className="hidden sm:block text-xs font-medium text-gray-500">
              Create your own free dashboard →
            </span>
            <Link to="/signup">
              <Button size="sm">
                Get started free
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-32">
            <Loader2 className="h-10 w-10 text-primary-500 animate-spin mb-4" />
            <p className="text-gray-500 text-sm">Loading shared dashboard...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-32 text-center space-y-4">
            <BarChart3 className="h-14 w-14 text-gray-300" />
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Dashboard unavailable</h2>
            <p className="text-sm text-gray-500 max-w-sm">{error}</p>
            <Link to="/signup">
              <Button>Create your own dashboard</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Shared badge */}
            <div className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400 font-semibold bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 px-3 py-2 rounded-lg w-fit">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              Read-only view — shared by {dashboard?.organization?.name || 'DataPilot user'}
            </div>

            <DashboardViewer
              dashboard={dashboard}
              fileData={fileData}
              readOnly={true}
            />
          </div>
        )}
      </main>

      {/* CTA footer */}
      <footer className="border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 mt-12 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 text-center space-y-3">
          <p className="text-sm font-bold text-gray-900 dark:text-white">
            Powered by <span className="text-primary-600">DataPilot</span>
          </p>
          <p className="text-xs text-gray-500">Turn your CSV data into beautiful, interactive dashboards with AI insights.</p>
          <Link to="/signup">
            <Button size="sm" className="mt-2">Start for free — no credit card needed</Button>
          </Link>
        </div>
      </footer>
    </div>
  );
}
