import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import PageTitle from '../components/PageTitle';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { FilePlus, FileSpreadsheet, ArrowLeft, Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { toast } from '../store/toastStore';

export default function ReportsNewPage() {
  const navigate = useNavigate();
  const [files, setFiles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedFileId, setSelectedFileId] = useState('');
  const [reportName, setReportName] = useState('');

  useEffect(() => {
    const fetchFiles = async () => {
      try {
        const data = await api.get('/files');
        setFiles(data);
        if (data.length > 0) {
          setSelectedFileId(data[0].id);
          setReportName(`${data[0].name.replace(/\.[^/.]+$/, '')} Dashboard`);
        }
      } catch (err) {
        console.error(err);
        toast.error('Failed to load data sources');
      } finally {
        setIsLoading(false);
      }
    };

    fetchFiles();
  }, []);

  const handleFileSelect = (file) => {
    setSelectedFileId(file.id);
    setReportName(`${file.name.replace(/\.[^/.]+$/, '')} Dashboard`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFileId || !reportName.trim()) {
      toast.error('Please enter a report name and select a data source.');
      return;
    }

    try {
      setIsSubmitting(true);
      const dashboard = await api.post('/dashboards', {
        name: reportName,
        fileId: selectedFileId,
        config: {},
      });
      toast.success('Dashboard created successfully!');
      navigate(`/dashboard/${dashboard.id}`);
    } catch (err) {
      console.error(err);
      toast.error(err.data?.error || 'Failed to create dashboard');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="h-8 w-8 text-primary-500 animate-spin mb-4" />
        <p className="text-gray-500">Loading your data sources...</p>
      </div>
    );
  }

  return (
    <>
      <PageTitle title="New Report" description="Create a new analytics report" />
      
      <div className="mb-6 flex items-center gap-3">
        <Link to="/reports" className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Create New Report</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Select a dataset to build your visualization dashboard</p>
        </div>
      </div>

      {files.length === 0 ? (
        <EmptyState
          icon={FilePlus}
          title="No datasets uploaded yet"
          description="You need to upload at least one dataset (CSV or Excel) before creating a report."
          action={
            <Link to="/data-sources">
              <Button>Go to Data Sources</Button>
            </Link>
          }
        />
      ) : (
        <form onSubmit={handleSubmit} className="max-w-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-sm p-6 space-y-6">
          <Input
            label="Report Name"
            placeholder="e.g. Sales Analysis Q3"
            value={reportName}
            onChange={(e) => setReportName(e.target.value)}
            required
            disabled={isSubmitting}
          />

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Select Data Source
            </label>
            <div className="grid gap-3 max-h-[300px] overflow-y-auto pr-1">
              {files.map((file) => (
                <div
                  key={file.id}
                  onClick={() => handleFileSelect(file)}
                  className={`flex items-center justify-between p-4 border rounded-xl cursor-pointer transition-all ${
                    selectedFileId === file.id
                      ? 'border-primary-500 bg-primary-50/30 dark:bg-primary-950/20 ring-1 ring-primary-500'
                      : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/40'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileSpreadsheet className={`h-5 w-5 shrink-0 ${selectedFileId === file.id ? 'text-primary-500' : 'text-gray-400'}`} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                        {file.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {file.rowCount.toLocaleString()} rows • {file.columnCount.toLocaleString()} columns • {new Date(file.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className={`h-5 w-5 rounded-full border flex items-center justify-center shrink-0 ${
                    selectedFileId === file.id
                      ? 'border-primary-500 bg-primary-500 text-white'
                      : 'border-gray-300 dark:border-gray-700'
                  }`}>
                    {selectedFileId === file.id && (
                      <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <polyline points="2.5 6 5 8.5 9.5 3.5" />
                      </svg>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-150 dark:border-gray-800">
            <Link to="/reports">
              <Button variant="outline" disabled={isSubmitting}>Cancel</Button>
            </Link>
            <Button type="submit" loading={isSubmitting}>
              Generate Dashboard
            </Button>
          </div>
        </form>
      )}
    </>
  );
}
