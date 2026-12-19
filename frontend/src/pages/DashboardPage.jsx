import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { LayoutDashboard, Upload, Plus, FileSpreadsheet, BarChart3, Loader2, ArrowRight } from 'lucide-react';
import PageTitle from '../components/PageTitle';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { api } from '../lib/api';
import { toast } from '../store/toastStore';

export default function DashboardPage() {
  const { user, organization } = useAuth();
  const [files, setFiles] = useState([]);
  const [dashboards, setDashboards] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true);
        const [filesData, dashData] = await Promise.all([
          api.get('/files'),
          api.get('/dashboards'),
        ]);
        setFiles(filesData);
        setDashboards(dashData);
      } catch (err) {
        console.error(err);
        toast.error('Failed to load dashboard overview');
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <Loader2 className="h-8 w-8 text-primary-500 animate-spin mb-3" />
        <p className="text-sm text-gray-500">Loading your workspace...</p>
      </div>
    );
  }

  const hasFiles = files.length > 0;
  const hasDashboards = dashboards.length > 0;

  return (
    <>
      <PageTitle title="Dashboard" description="Your DataPilot workspace overview" />

      {/* Welcome header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Welcome back, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          {organization?.name} · <span className="font-semibold text-primary-500">{organization?.plan}</span> plan
        </p>
      </div>

      {/* If no files at all — show full onboarding empty state */}
      {!hasFiles ? (
        <EmptyState
          icon={LayoutDashboard}
          title="Your workspace is empty"
          description="Start by uploading a CSV or Excel dataset. DataPilot will automatically parse it and build a beautiful analytics dashboard for you."
          action={
            <div className="flex flex-col sm:flex-row gap-3">
              <Link to="/data-sources">
                <Button>
                  <Upload className="h-4 w-4" />
                  Upload your first dataset
                </Button>
              </Link>
            </div>
          }
        />
      ) : (
        <div className="space-y-8">
          {/* Stats strip */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 shadow-xs">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Datasets Uploaded</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{files.length}</p>
            </div>
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 shadow-xs">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Dashboards Created</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{dashboards.length}</p>
            </div>
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 shadow-xs">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Data Rows</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
                {files.reduce((sum, f) => sum + (f.rowCount || 0), 0).toLocaleString()}
              </p>
            </div>
          </div>

          {/* Recent Dashboards */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Recent Dashboards</h2>
              <Link to="/reports" className="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400 font-semibold flex items-center gap-1">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {!hasDashboards ? (
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-8 text-center space-y-3">
                <BarChart3 className="h-10 w-10 text-gray-300 mx-auto" />
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">No dashboards yet</p>
                <p className="text-xs text-gray-500">Create a report from one of your {files.length} uploaded dataset(s).</p>
                <Link to="/reports/new">
                  <Button size="sm" className="mt-2">
                    <Plus className="h-4 w-4" />
                    Create your first dashboard
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {dashboards.slice(0, 6).map((dash) => (
                  <Link
                    key={dash.id}
                    to={`/dashboard/${dash.id}`}
                    className="group bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 shadow-xs hover:shadow-md hover:border-primary-300 dark:hover:border-primary-800 transition-all"
                  >
                    <div className="text-xs text-primary-500 font-semibold mb-2">
                      {dash.dataFile?.name || 'Dataset'}
                    </div>
                    <h3 className="font-bold text-gray-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                      {dash.name}
                    </h3>
                    <p className="text-xs text-gray-500 mt-2">
                      {dash.dataFile?.rowCount?.toLocaleString()} rows · Updated {new Date(dash.updatedAt).toLocaleDateString()}
                    </p>
                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-xs font-semibold text-primary-600 dark:text-primary-400 flex items-center gap-1 group-hover:gap-2 transition-all">
                        Open dashboard <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                      {dash.isShared && (
                        <span className="text-[10px] text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 rounded-full font-semibold">
                          Shared
                        </span>
                      )}
                    </div>
                  </Link>
                ))}

                {/* Add new report card */}
                <Link
                  to="/reports/new"
                  className="border-2 border-dashed border-gray-200 dark:border-gray-800 hover:border-primary-400 dark:hover:border-primary-700 rounded-2xl p-5 flex flex-col items-center justify-center text-center gap-2 transition-all group"
                >
                  <div className="h-10 w-10 rounded-full bg-gray-100 dark:bg-gray-800 group-hover:bg-primary-50 dark:group-hover:bg-primary-950/30 flex items-center justify-center transition-colors">
                    <Plus className="h-5 w-5 text-gray-400 group-hover:text-primary-500" />
                  </div>
                  <p className="text-sm font-semibold text-gray-500 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                    New Dashboard
                  </p>
                </Link>
              </div>
            )}
          </div>

          {/* Recent Datasets */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Your Datasets</h2>
              <Link to="/data-sources" className="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400 font-semibold flex items-center gap-1">
                Manage <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      <th className="px-5 py-3">Name</th>
                      <th className="px-5 py-3">Rows</th>
                      <th className="px-5 py-3">Columns</th>
                      <th className="px-5 py-3">Uploaded</th>
                      <th className="px-5 py-3">Dashboards</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-800 text-gray-700 dark:text-gray-300">
                    {files.slice(0, 5).map((file) => (
                      <tr key={file.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors">
                        <td className="px-5 py-3 font-medium flex items-center gap-2 text-gray-900 dark:text-white">
                          <FileSpreadsheet className="h-4 w-4 text-emerald-500 shrink-0" />
                          {file.name}
                        </td>
                        <td className="px-5 py-3 font-mono text-xs">{file.rowCount?.toLocaleString()}</td>
                        <td className="px-5 py-3 font-mono text-xs">{file.columnCount}</td>
                        <td className="px-5 py-3 text-gray-500">{new Date(file.createdAt).toLocaleDateString()}</td>
                        <td className="px-5 py-3">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                            {file.dashboardsCount || 0}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
