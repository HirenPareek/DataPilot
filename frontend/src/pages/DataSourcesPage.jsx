import { useState, useEffect } from 'react';
import PageTitle from '../components/PageTitle';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import Input from '../components/ui/Input';
import { Database, Upload, Eye, Trash2, X, FileSpreadsheet, Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { toast } from '../store/toastStore';
import { useAuth } from '../hooks/useAuth';

export default function DataSourcesPage() {
  const { organization } = useAuth();
  const [files, setFiles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  
  // Upload modal states
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [customName, setCustomName] = useState('');

  // Preview modal states
  const [previewData, setPreviewData] = useState(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  // Load files on mount
  const fetchFiles = async () => {
    try {
      setIsLoading(true);
      const data = await api.get('/files');
      setFiles(data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load data sources');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  // Format file size
  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Drag and drop handlers
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      processSelectedFile(e.target.files[0]);
    }
  };

  const processSelectedFile = (file) => {
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['csv', 'xlsx', 'xls'].includes(ext)) {
      toast.error('Invalid file type. Please upload a CSV or Excel file.');
      return;
    }

    // Determine limit
    let limitMb = 10;
    if (organization?.plan === 'PRO') limitMb = 50;
    if (organization?.plan === 'ENTERPRISE') limitMb = 500;

    if (file.size > limitMb * 1024 * 1024) {
      toast.error(`File size exceeds your plan limit of ${limitMb}MB. Please upgrade.`);
      return;
    }

    setSelectedFile(file);
    setCustomName(file.name.replace(/\.[^/.]+$/, ''));
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) return;

    try {
      setIsUploading(true);
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('name', customName);

      await api.post('/files/upload', formData);
      toast.success('File uploaded and analyzed successfully!');
      
      // Reset state
      setSelectedFile(null);
      setCustomName('');
      setShowUploadModal(false);
      
      // Refresh list
      fetchFiles();
    } catch (err) {
      console.error(err);
      toast.error(err.data?.error || 'Failed to upload file');
    } finally {
      setIsUploading(false);
    }
  };

  // Preview file rows
  const handlePreview = async (fileId) => {
    try {
      setIsPreviewLoading(true);
      const data = await api.get(`/files/${fileId}/preview`);
      setPreviewData(data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load file preview');
    } finally {
      setIsPreviewLoading(false);
    }
  };

  // Delete file
  const handleDelete = async (fileId, name, dashboardsCount) => {
    if (dashboardsCount > 0) {
      toast.error(`Cannot delete "${name}". It is linked to ${dashboardsCount} active dashboard(s). Delete the dashboard(s) first.`);
      return;
    }

    if (!window.confirm(`Are you sure you want to delete "${name}"? This action cannot be undone.`)) {
      return;
    }

    try {
      await api.delete(`/files/${fileId}`);
      toast.success('File deleted successfully');
      setFiles((prev) => prev.filter((f) => f.id !== fileId));
    } catch (err) {
      console.error(err);
      toast.error(err.data?.error || 'Failed to delete file');
    }
  };

  return (
    <>
      <PageTitle title="Data Sources" description="Manage your uploaded data files" />

      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Data Sources</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Upload and manage your datasets</p>
        </div>
        <Button onClick={() => setShowUploadModal(true)}>
          <Upload className="h-4 w-4" />
          Upload file
        </Button>
      </div>

      {/* Main content grid */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="h-8 w-8 text-primary-500 animate-spin mb-4" />
          <p className="text-gray-500">Loading datasets...</p>
        </div>
      ) : files.length === 0 ? (
        <EmptyState
          icon={Database}
          title="No files uploaded"
          description="Drag and drop a CSV or Excel file to get started. Free plan limit: 10MB max, up to 3 datasets."
          action={
            <Button onClick={() => setShowUploadModal(true)}>
              <Upload className="h-4 w-4" />
              Upload your first file
            </Button>
          }
        />
      ) : (
        <div className="bg-white dark:bg-gray-900 shadow-sm border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Original Name</th>
                  <th className="px-6 py-4">Rows / Columns</th>
                  <th className="px-6 py-4">Size</th>
                  <th className="px-6 py-4">Uploaded</th>
                  <th className="px-6 py-4">Dashboards</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800 text-sm text-gray-700 dark:text-gray-300">
                {files.map((file) => (
                  <tr key={file.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors">
                    <td className="px-6 py-4 font-medium text-gray-900 dark:text-white flex items-center gap-3">
                      <FileSpreadsheet className="h-5 w-5 text-emerald-500 shrink-0" />
                      <span className="truncate max-w-[200px]">{file.name}</span>
                    </td>
                    <td className="px-6 py-4 text-gray-500 max-w-[200px] truncate">{file.originalName}</td>
                    <td className="px-6 py-4 font-mono text-xs">
                      {file.rowCount.toLocaleString()} x {file.columnCount.toLocaleString()}
                    </td>
                    <td className="px-6 py-4">{formatBytes(file.fileSize)}</td>
                    <td className="px-6 py-4 text-gray-500">
                      {new Date(file.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
                        {file.dashboardsCount || 0} active
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePreview(file.id)}
                        disabled={isPreviewLoading}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Preview
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleDelete(file.id, file.name, file.dashboardsCount)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Upload File Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="relative w-full max-w-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-xl overflow-hidden animate-toast-enter">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-800">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Upload Dataset</h2>
              <button
                onClick={() => {
                  setSelectedFile(null);
                  setCustomName('');
                  setShowUploadModal(false);
                }}
                className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleUploadSubmit} className="p-6 space-y-6">
              
              {/* Drag Area */}
              {!selectedFile ? (
                <div
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-8 transition-colors text-center cursor-pointer ${
                    dragActive
                      ? 'border-primary-500 bg-primary-50/50 dark:bg-primary-950/20'
                      : 'border-gray-300 dark:border-gray-700 hover:border-primary-500 hover:bg-gray-50 dark:hover:bg-gray-800/40'
                  }`}
                  onClick={() => document.getElementById('file-upload-input').click()}
                >
                  <input
                    id="file-upload-input"
                    type="file"
                    className="hidden"
                    accept=".csv, .xlsx, .xls"
                    onChange={handleFileChange}
                  />
                  <div className="p-3 bg-primary-50 dark:bg-primary-950/30 text-primary-500 rounded-full mb-4">
                    <Upload className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    Drag and drop your file here, or <span className="text-primary-500">browse</span>
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    Supports CSV, XLS, XLSX (Max size: {organization?.plan === 'FREE' ? '10MB' : organization?.plan === 'PRO' ? '50MB' : '500MB'})
                  </p>
                </div>
              ) : (
                <div className="bg-gray-50 dark:bg-gray-800/40 rounded-xl p-4 border border-gray-200 dark:border-gray-850 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileSpreadsheet className="h-8 w-8 text-emerald-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatBytes(selectedFile.size)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      setCustomName('');
                    }}
                    className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full text-gray-500"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* Custom Display Name */}
              {selectedFile && (
                <Input
                  label="Dataset Name"
                  placeholder="Enter custom name for this dataset"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  required
                />
              )}

              {/* Modal Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-800">
                <Button
                  variant="outline"
                  onClick={() => {
                    setSelectedFile(null);
                    setCustomName('');
                    setShowUploadModal(false);
                  }}
                  disabled={isUploading}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={!selectedFile} loading={isUploading}>
                  Upload & Analyze
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Table Modal */}
      {previewData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="relative w-full max-w-4xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-xl overflow-hidden animate-toast-enter flex flex-col max-h-[85vh]">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-800 shrink-0">
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">Dataset Preview</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Showing first 10 rows of {previewData.name} ({previewData.rowCount.toLocaleString()} total rows)
                </p>
              </div>
              <button
                onClick={() => setPreviewData(null)}
                className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body / Table Preview */}
            <div className="p-6 overflow-auto grow">
              {previewData.previewRows.length === 0 ? (
                <div className="text-center py-10 text-gray-500 text-sm">
                  This dataset has no rows.
                </div>
              ) : (
                <div className="border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400 font-semibold uppercase whitespace-nowrap">
                          <th className="px-4 py-3 border-r border-gray-200 dark:border-gray-800 text-center w-12">#</th>
                          {previewData.columns.map((col, idx) => (
                            <th key={idx} className="px-4 py-3 border-r border-gray-200 dark:border-gray-800">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-800 text-gray-700 dark:text-gray-300 font-mono">
                        {previewData.previewRows.map((row, rowIdx) => (
                          <tr key={rowIdx} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                            <td className="px-4 py-2.5 border-r border-gray-200 dark:border-gray-800 text-gray-400 text-center font-sans font-medium">
                              {rowIdx + 1}
                            </td>
                            {previewData.columns.map((col, colIdx) => (
                              <td key={colIdx} className="px-4 py-2.5 border-r border-gray-200 dark:border-gray-800 whitespace-nowrap max-w-[200px] truncate">
                                {row[col] !== undefined && row[col] !== null ? String(row[col]) : <span className="text-gray-400 italic">null</span>}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-800 shrink-0 flex justify-end">
              <Button onClick={() => setPreviewData(null)}>Close Preview</Button>
            </div>

          </div>
        </div>
      )}
    </>
  );
}
