import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileBarChart, Plus, Copy, Share2, Trash2, Calendar, Eye, Loader2, X, Clipboard, ExternalLink } from 'lucide-react';
import PageTitle from '../components/PageTitle';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { api } from '../lib/api';
import { toast } from '../store/toastStore';
import { useAuth } from '../hooks/useAuth';

export default function ReportsPage() {
  const { organization } = useAuth();
  const [dashboards, setDashboards] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Sharing modal state
  const [sharingDashboard, setSharingDashboard] = useState(null);
  const [shareExpiry, setShareExpiry] = useState('none');
  const [isShareUpdating, setIsShareUpdating] = useState(false);

  const fetchDashboards = async () => {
    try {
      setIsLoading(true);
      const data = await api.get('/dashboards');
      setDashboards(data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load dashboards');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboards();
  }, []);

  const handleDuplicate = async (id) => {
    try {
      const copy = await api.post(`/dashboards/${id}/duplicate`);
      toast.success('Dashboard duplicated successfully');
      setDashboards((prev) => [copy, ...prev]);
    } catch (err) {
      console.error(err);
      toast.error(err.data?.error || 'Failed to duplicate dashboard');
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"?`)) return;

    try {
      await api.delete(`/dashboards/${id}`);
      toast.success('Dashboard deleted successfully');
      setDashboards((prev) => prev.filter((d) => d.id !== id));
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete dashboard');
    }
  };

  const handleOpenShareModal = (dashboard) => {
    if (organization?.plan === 'FREE') {
      toast.error('Sharing is a PRO feature. Please upgrade your plan.');
      return;
    }
    setSharingDashboard(dashboard);
    
    // Determine default select value for expiry
    if (!dashboard.shareExpiry) {
      setShareExpiry('none');
    } else {
      const days = Math.round((new Date(dashboard.shareExpiry) - new Date()) / (24 * 60 * 60 * 1000));
      if (days <= 7) setShareExpiry('7');
      else setShareExpiry('30');
    }
  };

  const handleSaveShareSettings = async () => {
    if (!sharingDashboard) return;

    try {
      setIsShareUpdating(true);
      const expiryDays = shareExpiry === 'none' ? null : shareExpiry;
      const updated = await api.post(`/dashboards/${sharingDashboard.id}/share`, {
        isShared: true,
        expiryDays,
      });

      // Update local state
      setDashboards((prev) => prev.map((d) => (d.id === updated.id ? { ...d, ...updated } : d)));
      setSharingDashboard({ ...sharingDashboard, ...updated });
      toast.success('Sharing link active!');
    } catch (err) {
      console.error(err);
      toast.error(err.data?.error || 'Failed to update share settings');
    } finally {
      setIsShareUpdating(false);
    }
  };

  const handleRevokeShare = async () => {
    if (!sharingDashboard) return;

    try {
      setIsShareUpdating(true);
      const updated = await api.post(`/dashboards/${sharingDashboard.id}/share`, {
        isShared: false,
      });

      // Update local state
      setDashboards((prev) => prev.map((d) => (d.id === updated.id ? { ...d, ...updated } : d)));
      setSharingDashboard({ ...sharingDashboard, ...updated });
      toast.success('Sharing revoked successfully');
    } catch (err) {
      console.error(err);
      toast.error(err.data?.error || 'Failed to revoke share link');
    } finally {
      setIsShareUpdating(false);
    }
  };

  const handleCopyLink = (token) => {
    const url = `${window.location.origin}/shared/${token}`;
    navigator.clipboard.writeText(url);
    toast.success('Link copied to clipboard!');
  };

  return (
    <>
      <PageTitle title="Reports" description="Manage your saved dashboards and reports" />
      
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Reports</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Your saved dashboards and reports</p>
        </div>
        <Link to="/reports/new">
          <Button>
            <Plus className="h-4 w-4" />
            New report
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="h-8 w-8 text-primary-500 animate-spin mb-4" />
          <p className="text-gray-500">Loading reports...</p>
        </div>
      ) : dashboards.length === 0 ? (
        <EmptyState
          icon={FileBarChart}
          title="No reports created yet"
          description="Create custom dashboards from your uploaded datasets to slice and dice your data."
          action={
            <Link to="/reports/new">
              <Button>
                <Plus className="h-4 w-4" />
                Create your first report
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {dashboards.map((dashboard) => (
            <div
              key={dashboard.id}
              className="group relative bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-xs hover:shadow-md transition-all p-5 flex flex-col justify-between overflow-hidden"
            >
              <div>
                {/* File link banner */}
                <div className="text-xs text-primary-500 font-semibold mb-2 bg-primary-50 dark:bg-primary-950/40 px-2.5 py-1 rounded-md inline-block max-w-full truncate">
                  Dataset: {dashboard.dataFile?.name || 'Deleted source'}
                </div>
                
                {/* Title */}
                <h3 className="text-lg font-bold text-gray-900 dark:text-white truncate mt-1">
                  {dashboard.name}
                </h3>
                
                {/* Metadata */}
                <div className="flex flex-col gap-1.5 text-xs text-gray-500 dark:text-gray-400 mt-3 font-medium">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    Created: {new Date(dashboard.createdAt).toLocaleDateString()}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Eye className="h-3.5 w-3.5" />
                    Last Viewed:{' '}
                    {dashboard.lastViewedAt
                      ? new Date(dashboard.lastViewedAt).toLocaleDateString()
                      : 'Never'}
                  </div>
                </div>
              </div>

              {/* Actions row */}
              <div className="flex items-center justify-between border-t border-gray-150 dark:border-gray-850 mt-5 pt-4">
                <Link to={`/dashboard/${dashboard.id}`} className="grow mr-2">
                  <Button size="sm" className="w-full">
                    View
                  </Button>
                </Link>
                <div className="flex gap-1">
                  <button
                    onClick={() => handleDuplicate(dashboard.id)}
                    title="Duplicate dashboard"
                    className="p-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleOpenShareModal(dashboard)}
                    title="Share dashboard"
                    className={`p-2 rounded-lg transition-colors border ${
                      dashboard.isShared
                        ? 'text-emerald-500 border-emerald-250 bg-emerald-50/50 dark:bg-emerald-950/20'
                        : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900'
                    }`}
                  >
                    <Share2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(dashboard.id, dashboard.name)}
                    title="Delete report"
                    className="p-2 text-red-500 hover:text-red-700 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 rounded-lg transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Share Modal Dialog */}
      {sharingDashboard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="relative w-full max-w-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-xl overflow-hidden animate-toast-enter p-6 space-y-6">
            
            {/* Header */}
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-800 pb-3">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Share Dashboard</h2>
              <button
                onClick={() => setSharingDashboard(null)}
                className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Sharing link status */}
            {sharingDashboard.isShared ? (
              <div className="space-y-4">
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300 rounded-xl text-sm border border-emerald-100 dark:border-emerald-900/30 flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  Public sharing link is active and readable by anyone.
                </div>

                {/* Sharing input box */}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2 text-xs font-mono select-all text-gray-700 dark:text-gray-300 focus:outline-none"
                    value={`${window.location.origin}/shared/${sharingDashboard.shareToken}`}
                  />
                  <button
                    onClick={() => handleCopyLink(sharingDashboard.shareToken)}
                    className="p-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl transition-colors shrink-0"
                    title="Copy to clipboard"
                  >
                    <Clipboard className="h-4 w-4" />
                  </button>
                  <a
                    href={`/shared/${sharingDashboard.shareToken}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2.5 border border-gray-300 dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-850 shrink-0 text-gray-600 dark:text-gray-300"
                    title="Open in new tab"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>

                {/* Expiry display */}
                <p className="text-xs text-gray-500">
                  {sharingDashboard.shareExpiry ? (
                    <>Expires on: {new Date(sharingDashboard.shareExpiry).toLocaleString()}</>
                  ) : (
                    <>This link does not expire automatically.</>
                  )}
                </p>

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-850">
                  <Button variant="danger" onClick={handleRevokeShare} loading={isShareUpdating}>
                    Revoke Share Link
                  </Button>
                  <Button variant="outline" onClick={() => setSharingDashboard(null)}>
                    Close
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Enable public access to share this dashboard with stakeholders. Generates a read-only token link.
                </p>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-750 dark:text-gray-300">
                    Link Expiration
                  </label>
                  <select
                    value={shareExpiry}
                    onChange={(e) => setShareExpiry(e.target.value)}
                    className="w-full bg-white dark:bg-gray-950 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="none">Never Expire</option>
                    <option value="7">Expire in 7 Days</option>
                    <option value="30">Expire in 30 Days</option>
                  </select>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-850">
                  <Button variant="outline" onClick={() => setSharingDashboard(null)} disabled={isShareUpdating}>
                    Cancel
                  </Button>
                  <Button onClick={handleSaveShareSettings} loading={isShareUpdating}>
                    Activate Share Link
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
