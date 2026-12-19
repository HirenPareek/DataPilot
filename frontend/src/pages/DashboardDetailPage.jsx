import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import PageTitle from '../components/PageTitle';
import Button from '../components/ui/Button';
import { Loader2, ArrowLeft, BarChart3 } from 'lucide-react';
import { api } from '../lib/api';
import { toast } from '../store/toastStore';
import DashboardViewer from '../components/dashboard/DashboardViewer';

export default function DashboardDetailPage() {
  const { id } = useParams();
  const [dashboard, setDashboard] = useState(null);
  const [fileData, setFileData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Load dashboard metadata first
        const dash = await api.get(`/dashboards/${id}`);
        setDashboard(dash);

        // Then fetch the full file data using the fileId from dashboard
        const fd = await api.get(`/files/${dash.fileId}/data`);
        setFileData(fd);
      } catch (err) {
        console.error(err);
        setError(err.data?.error || 'Failed to load dashboard');
        toast.error('Failed to load dashboard data');
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, [id]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <Loader2 className="h-10 w-10 text-primary-500 animate-spin mb-4" />
        <p className="text-gray-500 text-sm">Loading your dashboard and parsing data...</p>
      </div>
    );
  }

  if (error || !dashboard || !fileData) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center space-y-4">
        <BarChart3 className="h-12 w-12 text-gray-300" />
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">Dashboard not found</h2>
        <p className="text-sm text-gray-500">{error || 'The dashboard or its data source could not be loaded.'}</p>
        <Link to="/reports">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Back to Reports
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <>
      <PageTitle title={dashboard.name} description="Interactive analytics dashboard" />

      <div className="mb-4 flex items-center gap-3">
        <Link to="/reports" className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <span className="text-sm text-gray-500">Reports /</span>
        <span className="text-sm font-semibold text-gray-900 dark:text-white">{dashboard.name}</span>
      </div>

      <DashboardViewer
        dashboard={dashboard}
        fileData={fileData}
        readOnly={false}
        onShareClick={() => {/* Share handler — navigate to reports page for now */}}
      />
    </>
  );
}
