import { useState, useMemo, useRef } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ScatterChart,
  Scatter,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  TrendingUp,
  Award,
  Megaphone,
  Users,
  Sparkles,
  Download,
  Share2,
  Calendar,
  Filter,
  CheckCircle,
  AlertTriangle,
  Info,
  Send,
  Loader2,
  Lock,
} from 'lucide-react';
import { detectColumns, calculateKPIs, getOverviewData, getSalesData, getMarketingData, getCustomerData } from '../../lib/chartHelpers';
import Button from '../ui/Button';
import { toast } from '../../store/toastStore';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#8b5cf6', '#f43f5e', '#06b6d4'];

export default function DashboardViewer({ dashboard, fileData, readOnly = false, onShareClick }) {
  const organization = useAuthStore((s) => s.organization);
  const canExport = !readOnly && organization?.plan !== 'FREE';
  const [activeTab, setActiveTab] = useState('overview');
  
  // Filters state
  const [region, setRegion] = useState('all');
  const [category, setCategory] = useState('all');
  const [channel, setChannel] = useState('all');
  const [salesperson, setSalesperson] = useState('all');

  // Compare mode state
  const [compareMode, setCompareMode] = useState(false);
  const [compareRegion, setCompareRegion] = useState('all');
  const [compareCategory, setCompareCategory] = useState('all');

  // AI chat state
  const [chatQuestion, setChatQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [isChatLoading, setIsChatLoading] = useState(false);

  // AI Insights state
  const [insights, setInsights] = useState([]);
  const [isInsightsLoading, setIsInsightsLoading] = useState(false);
  const [insightsGenerated, setInsightsGenerated] = useState(false);

  const dashboardRef = useRef(null);

  const mapping = useMemo(() => {
    return detectColumns(fileData.columns, fileData.rows?.[0] || {});
  }, [fileData]);

  // Unique options for filters
  const filterOptions = useMemo(() => {
    const getUniques = (colName) => {
      if (!colName) return [];
      const vals = fileData.rows.map((r) => r[colName]).filter((v) => v !== undefined && v !== null && v !== '');
      return Array.from(new Set(vals));
    };

    return {
      regions: getUniques(mapping.region),
      categories: getUniques(mapping.category),
      channels: getUniques(mapping.channel),
      salespersons: getUniques(mapping.salesperson),
    };
  }, [fileData.rows, mapping]);

  // Filtered rows
  const filteredData = useMemo(() => {
    const filter = (reg, cat, chan, sp) => {
      return fileData.rows.filter((row) => {
        if (reg !== 'all' && String(row[mapping.region]) !== reg) return false;
        if (cat !== 'all' && String(row[mapping.category]) !== cat) return false;
        if (chan !== 'all' && String(row[mapping.channel]) !== chan) return false;
        if (sp !== 'all' && String(row[mapping.salesperson]) !== sp) return false;
        return true;
      });
    };

    const primary = filter(region, category, channel, salesperson);
    const secondary = compareMode ? filter(compareRegion, compareCategory, 'all', 'all') : [];

    return {
      primary,
      secondary,
    };
  }, [fileData.rows, region, category, channel, salesperson, compareMode, compareRegion, compareCategory, mapping]);

  // Math aggregates
  const kpis = useMemo(() => calculateKPIs(filteredData.primary, mapping), [filteredData.primary, mapping]);
  const compareKpis = useMemo(() => {
    return compareMode ? calculateKPIs(filteredData.secondary, mapping) : null;
  }, [filteredData.secondary, mapping, compareMode]);

  const overviewCharts = useMemo(() => getOverviewData(filteredData.primary, mapping), [filteredData.primary, mapping]);
  const salesCharts = useMemo(() => getSalesData(filteredData.primary, mapping), [filteredData.primary, mapping]);
  const marketingCharts = useMemo(() => getMarketingData(filteredData.primary, mapping), [filteredData.primary, mapping]);
  const customerCharts = useMemo(() => getCustomerData(filteredData.primary, mapping), [filteredData.primary, mapping]);

  // Export Dashboard as PDF
  const exportPDF = async () => {
    if (readOnly) return;
    if (!canExport) {
      toast.error('PDF export is available on PRO and Enterprise plans.');
      return;
    }
    if (!dashboardRef.current) return;
    
    try {
      toast.info('Generating PDF report...');
      const canvas = await html2canvas(dashboardRef.current, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const pageHeight = 295;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }
      
      pdf.save(`${dashboard.name || 'DataPilot-Report'}.pdf`);
      toast.success('PDF report exported successfully');
    } catch (err) {
      console.error(err);
      toast.error('Failed to export PDF');
    }
  };

  // Generate AI Insights
  const generateInsights = async () => {
    if (readOnly) return;
    try {
      setIsInsightsLoading(true);
      
      const res = await api.post(`/insights/generate`, {
        fileId: dashboard.fileId,
        dashboardId: dashboard.id,
      });

      if (res.mock) {
        setInsights([]);
        setInsightsGenerated(false);
        toast.error('Live AI insights are unavailable because ANTHROPIC_API_KEY is not configured.');
        return;
      }

      setInsights(res.insights || []);
      setInsightsGenerated(true);
      toast.success('AI Insights generated successfully!');
    } catch (err) {
      console.error(err);
      toast.error(err.data?.error || 'Failed to generate AI insights');
    } finally {
      setIsInsightsLoading(false);
    }
  };

  // AI Chat Submit
  const handleChatSubmit = async (e) => {
    e.preventDefault();
    if (readOnly || !chatQuestion.trim()) return;

    const userMsg = { id: Date.now(), role: 'user', content: chatQuestion };
    setChatHistory((prev) => [...prev, userMsg]);
    setChatQuestion('');
    setIsChatLoading(true);

    try {
      const res = await api.post(`/insights/chat`, {
        dashboardId: dashboard.id,
        question: userMsg.content,
      });

      if (res.mock) {
        toast.error('Live AI chat is unavailable because ANTHROPIC_API_KEY is not configured.');
        return;
      }
      
      const aiMsg = { id: Date.now() + 1, role: 'assistant', content: res.answer };
      setChatHistory((prev) => [...prev, aiMsg]);
    } catch (err) {
      console.error(err);
      toast.error(err.data?.error || 'Claude API failed to reply');
    } finally {
      setIsChatLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top action bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-4 rounded-xl shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">{dashboard.name}</h2>
          <p className="text-xs text-gray-500 mt-0.5">Rows: {fileData.rowCount.toLocaleString()} • Columns: {fileData.columnCount}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!readOnly && onShareClick && (
            <Button variant="outline" size="sm" onClick={onShareClick}>
              <Share2 className="h-4 w-4" />
              Share
            </Button>
          )}
          {!readOnly && (
            <Button variant="outline" size="sm" onClick={exportPDF}>
              <Download className="h-4 w-4" />
              PDF Export
            </Button>
          )}
        </div>
      </div>

      {/* Filters & Control bar */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-4 rounded-xl shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 font-semibold text-sm text-gray-900 dark:text-white">
            <Filter className="h-4 w-4 text-primary-500" />
            Interactive Filters
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={compareMode}
              onChange={(e) => setCompareMode(e.target.checked)}
              className="rounded-md border-gray-300 dark:border-gray-700 text-primary-600 focus:ring-primary-500 h-4 w-4"
            />
            Compare Mode
          </label>
        </div>

        <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
          {mapping.region && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-500">Region</label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-300 dark:border-gray-700 rounded-lg px-2.5 py-1.5 text-xs text-gray-700 dark:text-gray-350"
              >
                <option value="all">All Regions</option>
                {filterOptions.regions.map((opt, i) => (
                  <option key={i} value={opt}>{String(opt)}</option>
                ))}
              </select>
            </div>
          )}

          {mapping.category && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-500">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-300 dark:border-gray-700 rounded-lg px-2.5 py-1.5 text-xs text-gray-700 dark:text-gray-350"
              >
                <option value="all">All Categories</option>
                {filterOptions.categories.map((opt, i) => (
                  <option key={i} value={opt}>{String(opt)}</option>
                ))}
              </select>
            </div>
          )}

          {mapping.channel && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-500">Channel</label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-300 dark:border-gray-700 rounded-lg px-2.5 py-1.5 text-xs text-gray-700 dark:text-gray-350"
              >
                <option value="all">All Channels</option>
                {filterOptions.channels.map((opt, i) => (
                  <option key={i} value={opt}>{String(opt)}</option>
                ))}
              </select>
            </div>
          )}

          {mapping.salesperson && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-500">Sales Representative</label>
              <select
                value={salesperson}
                onChange={(e) => setSalesperson(e.target.value)}
                className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-300 dark:border-gray-700 rounded-lg px-2.5 py-1.5 text-xs text-gray-700 dark:text-gray-350"
              >
                <option value="all">All Reps</option>
                {filterOptions.salespersons.map((opt, i) => (
                  <option key={i} value={opt}>{String(opt)}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Compare filters dropdown */}
        {compareMode && (
          <div className="p-3 bg-primary-50/20 dark:bg-primary-950/10 border border-primary-100 dark:border-primary-900/25 rounded-xl space-y-2">
            <p className="text-xs font-semibold text-primary-500">Compare Target Filters</p>
            <div className="grid gap-3 grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-500">Comparison Region</label>
                <select
                  value={compareRegion}
                  onChange={(e) => setCompareRegion(e.target.value)}
                  className="w-full bg-white dark:bg-gray-950 border border-gray-300 dark:border-gray-700 rounded-lg px-2.5 py-1.5 text-xs text-gray-700 dark:text-gray-350 font-medium"
                >
                  <option value="all">All Regions (Base)</option>
                  {filterOptions.regions.map((opt, i) => (
                    <option key={i} value={opt}>{String(opt)}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-500">Comparison Category</label>
                <select
                  value={compareCategory}
                  onChange={(e) => setCompareCategory(e.target.value)}
                  className="w-full bg-white dark:bg-gray-950 border border-gray-300 dark:border-gray-700 rounded-lg px-2.5 py-1.5 text-xs text-gray-700 dark:text-gray-350 font-medium"
                >
                  <option value="all">All Categories (Base)</option>
                  {filterOptions.categories.map((opt, i) => (
                    <option key={i} value={opt}>{String(opt)}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Tabs navigation */}
      <div className="flex border-b border-gray-200 dark:border-gray-800 overflow-x-auto whitespace-nowrap scrollbar-none gap-2">
        {[
          { id: 'overview', label: 'Overview', icon: TrendingUp },
          { id: 'sales', label: 'Sales Leaderboard', icon: Award },
          { id: 'marketing', label: 'Marketing ROI', icon: Megaphone },
          { id: 'customer', label: 'Customer Insights', icon: Users },
          { id: 'ai_insights', label: 'AI Analytics', icon: Sparkles },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-all ${
                activeTab === tab.id
                  ? 'border-primary-500 text-primary-650 dark:text-primary-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Dashboard visual frame (for pdf printing) */}
      <div ref={dashboardRef} className="space-y-6 bg-gray-50 dark:bg-gray-950/20 p-1 rounded-xl">
        
        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* KPI Cards Row */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
              {[
                { label: 'Total Revenue', value: mapping.revenue ? `$${kpis.totalRevenue.toLocaleString(undefined, { maximumFractionDigits: 0 })}` : '—', comp: compareMode && mapping.revenue ? `$${compareKpis.totalRevenue.toLocaleString(undefined, { maximumFractionDigits: 0 })}` : '—' },
                { label: 'Total Profit', value: mapping.profit ? `$${kpis.totalProfit.toLocaleString(undefined, { maximumFractionDigits: 0 })}` : '—', comp: compareMode && mapping.profit ? `$${compareKpis.totalProfit.toLocaleString(undefined, { maximumFractionDigits: 0 })}` : '—' },
                { label: 'Units Sold', value: mapping.units ? kpis.unitsSold.toLocaleString() : '—', comp: compareMode && mapping.units ? compareKpis.unitsSold.toLocaleString() : '—' },
                { label: 'Profit Margin', value: mapping.revenue && mapping.profit ? `${kpis.profitMargin.toFixed(1)}%` : '—', comp: compareMode && mapping.revenue && mapping.profit ? `${compareKpis.profitMargin.toFixed(1)}%` : '—' },
                { label: 'Avg Discount', value: mapping.discount ? `${(kpis.avgDiscount * 100).toFixed(1)}%` : '—', comp: compareMode && mapping.discount ? `${(compareKpis.avgDiscount * 100).toFixed(1)}%` : '—' },
                { label: 'Avg Satisfaction', value: mapping.satisfaction ? `${kpis.avgSatisfaction.toFixed(1)} ★` : '—', comp: compareMode && mapping.satisfaction ? `${compareKpis.avgSatisfaction.toFixed(1)} ★` : '—' },
              ].map((card, idx) => (
                <div key={idx} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 shadow-xs">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{card.label}</p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{card.value}</p>
                  {compareMode && (
                    <div className="text-[10px] font-semibold text-primary-500 mt-1 border-t border-gray-100 dark:border-gray-800 pt-1">
                      Compare: {card.comp}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Charts Row 1: Line and Donut */}
            <div className="grid gap-6 md:grid-cols-3">
              <div className="md:col-span-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5 rounded-2xl shadow-xs">
                <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-4">Revenue Trend Over Time</h3>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={overviewCharts.trendData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                      <XAxis dataKey="name" stroke="#9ca3af" fontSize={10} tickLine={false} />
                      <YAxis stroke="#9ca3af" fontSize={10} tickLine={false} />
                      <Tooltip />
                      <Line type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={2.5} dot={false} name="Revenue" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5 rounded-2xl shadow-xs">
                <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-4">Revenue by Sales Channel</h3>
                <div className="h-72 flex items-center justify-center">
                  {overviewCharts.channelData.length === 0 ? (
                    <p className="text-xs text-gray-500">No channel data available</p>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={overviewCharts.channelData}
                          innerRadius={60}
                          outerRadius={85}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {overviewCharts.channelData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => `$${value.toLocaleString()}`} />
                        <Legend verticalAlign="bottom" height={36} iconType="circle" />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>

            {/* Charts Row 2: Bar charts */}
            <div className="grid gap-6 md:grid-cols-2">
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5 rounded-2xl shadow-xs">
                <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-4">Revenue by Category</h3>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overviewCharts.categoryData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                      <XAxis dataKey="name" stroke="#9ca3af" fontSize={10} tickLine={false} />
                      <YAxis stroke="#9ca3af" fontSize={10} tickLine={false} />
                      <Tooltip formatter={(value) => `$${value.toLocaleString()}`} />
                      <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} name="Revenue" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5 rounded-2xl shadow-xs">
                <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-4">Revenue by Region</h3>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overviewCharts.regionData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                      <XAxis dataKey="name" stroke="#9ca3af" fontSize={10} tickLine={false} />
                      <YAxis stroke="#9ca3af" fontSize={10} tickLine={false} />
                      <Tooltip formatter={(value) => `$${value.toLocaleString()}`} />
                      <Bar dataKey="value" fill="#10b981" radius={[4, 4, 0, 0]} name="Revenue" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SALES */}
        {activeTab === 'sales' && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 shadow-xs">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Top Performing Region</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{salesCharts.topRegion}</p>
              </div>
            </div>

            {/* Leaderboard and Scatter */}
            <div className="grid gap-6 md:grid-cols-3">
              <div className="md:col-span-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5 rounded-2xl shadow-xs">
                <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-4">Salesperson Leaderboard</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-850 text-gray-500 font-semibold uppercase tracking-wider bg-gray-50 dark:bg-gray-800">
                        <th className="px-4 py-2">Rep Name</th>
                        <th className="px-4 py-2">Revenue</th>
                        <th className="px-4 py-2">Profit</th>
                        <th className="px-4 py-2">Units Sold</th>
                        <th className="px-4 py-2">Satisfaction</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-155 dark:divide-gray-800 text-gray-700 dark:text-gray-300">
                      {salesCharts.leaderboard.map((rep, idx) => (
                        <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                          <td className="px-4 py-2.5 font-medium text-gray-900 dark:text-white flex items-center gap-2">
                            <span className="h-5 w-5 bg-primary-100 dark:bg-primary-950 text-primary-700 dark:text-primary-350 rounded-full flex items-center justify-center font-bold text-[10px]">
                              {idx + 1}
                            </span>
                            {rep.name}
                          </td>
                          <td className="px-4 py-2.5">${rep.revenue.toLocaleString()}</td>
                          <td className="px-4 py-2.5">${rep.profit.toLocaleString()}</td>
                          <td className="px-4 py-2.5">{rep.units.toLocaleString()}</td>
                          <td className="px-4 py-2.5 font-semibold text-amber-500">
                            {rep.satisfaction !== null ? `${rep.satisfaction} ★` : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5 rounded-2xl shadow-xs">
                <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-4">Revenue vs Profit Scatter</h3>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" dataKey="revenue" name="Revenue" stroke="#9ca3af" fontSize={10} unit="$" />
                      <YAxis type="number" dataKey="profit" name="Profit" stroke="#9ca3af" fontSize={10} unit="$" />
                      <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                      <Scatter name="Reps" data={salesCharts.leaderboard} fill="#8b5cf6" />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: MARKETING */}
        {activeTab === 'marketing' && (
          <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5 rounded-2xl shadow-xs">
                <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-4">ROI by Channel (Revenue / Spend)</h3>
                <div className="h-72">
                  {marketingCharts.roiData.length === 0 ? (
                    <p className="text-center text-xs text-gray-500 py-20">No marketing spend data detected</p>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={marketingCharts.roiData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" stroke="#9ca3af" fontSize={10} />
                        <YAxis stroke="#9ca3af" fontSize={10} />
                        <Tooltip />
                        <Bar dataKey="roi" fill="#3b82f6" name="ROI Multiple" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5 rounded-2xl shadow-xs">
                <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-4">Marketing Spend vs Revenue Correlation</h3>
                <div className="h-72">
                  {marketingCharts.scatterSpendRev.length === 0 ? (
                    <p className="text-center text-xs text-gray-500 py-20">No marketing spend data detected</p>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <ScatterChart>
                        <CartesianGrid />
                        <XAxis type="number" dataKey="spend" name="Spend" stroke="#9ca3af" fontSize={10} unit="$" />
                        <YAxis type="number" dataKey="revenue" name="Revenue" stroke="#9ca3af" fontSize={10} unit="$" />
                        <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                        <Scatter name="Campaigns" data={marketingCharts.scatterSpendRev} fill="#ec4899" />
                      </ScatterChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: CUSTOMER */}
        {activeTab === 'customer' && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              {customerCharts.channelTimeCards.map((card, idx) => (
                <div key={idx} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 shadow-xs">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{card.name} Processing Time</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{card.avg} days</p>
                  <p className="text-[10px] text-gray-500 mt-1">Min: {card.min}d • Max: {card.max}d</p>
                </div>
              ))}
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5 rounded-2xl shadow-xs">
                <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-4">Satisfaction Score Distribution</h3>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={customerCharts.satDistData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" stroke="#9ca3af" fontSize={10} />
                      <YAxis stroke="#9ca3af" fontSize={10} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#f59e0b" name="Orders count" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5 rounded-2xl shadow-xs">
                <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-4">Avg CSAT Score by Category</h3>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={customerCharts.catSatData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" stroke="#9ca3af" fontSize={10} />
                      <YAxis stroke="#9ca3af" fontSize={10} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#10b981" name="Rating (Stars)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: AI ANALYTICS */}
        {activeTab === 'ai_insights' && (
          <div className="space-y-6">
            
            {/* Top Insight Cards */}
            {!insightsGenerated ? (
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-10 rounded-2xl shadow-xs text-center space-y-4">
                <Sparkles className="h-10 w-10 text-primary-500 mx-auto animate-pulse" />
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">AI-Generated Insights</h3>
                <p className="text-sm text-gray-500 max-w-md mx-auto">
                  {readOnly
                    ? 'AI insights can only be generated by members of this workspace.'
                    : 'Automatically parse your dataset columns, values, and trends to extract key performance warnings and opportunities.'}
                </p>
                {!readOnly && (
                  <Button onClick={generateInsights} loading={isInsightsLoading}>
                    Generate 8 AI Insights
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {insights.map((insight, idx) => {
                  const isPos = insight.type === 'positive';
                  const isWarn = insight.type === 'warning';
                  const Icon = isPos ? CheckCircle : isWarn ? AlertTriangle : Info;
                  const border = isPos
                    ? 'border-emerald-250 bg-emerald-50/20 dark:border-emerald-950/20'
                    : isWarn
                    ? 'border-amber-250 bg-amber-50/20 dark:border-amber-950/20'
                    : 'border-blue-250 bg-blue-50/20 dark:border-blue-950/20';
                  const text = isPos ? 'text-emerald-500' : isWarn ? 'text-amber-500' : 'text-blue-500';

                  return (
                    <div key={idx} className={`border rounded-xl p-4 flex gap-3 shadow-xs bg-white dark:bg-gray-900 ${border}`}>
                      <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${text}`} />
                      <div className="space-y-1">
                        <h4 className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-1.5">
                          {insight.title}
                          {insight.metric && (
                            <span className="text-[10px] bg-white dark:bg-gray-950 px-2 py-0.5 rounded-full border dark:border-gray-800 font-semibold font-mono text-gray-600 dark:text-gray-400">
                              {insight.metric}
                            </span>
                          )}
                        </h4>
                        <p className="text-xs text-gray-600 dark:text-gray-450 leading-relaxed">
                          {insight.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Chat Interface "Ask your data" */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-xs flex flex-col h-[400px]">
              <div className="px-5 py-3 border-b border-gray-150 dark:border-gray-850 flex items-center justify-between">
                <span className="text-xs font-bold text-gray-950 dark:text-white uppercase tracking-wider">Ask Your Data (Claude 3.5 Sonnet)</span>
                {readOnly && (
                  <span className="text-[10px] border border-gray-300 dark:border-gray-800 rounded-full px-2.5 py-0.5 font-medium flex items-center gap-1 bg-gray-50 dark:bg-gray-900">
                    <Lock className="h-3 w-3" />
                    Read-only
                  </span>
                )}
              </div>
              
              {/* Messages list */}
              <div className="grow overflow-y-auto p-4 space-y-4 text-sm font-sans flex flex-col">
                {chatHistory.length === 0 ? (
                  <div className="text-center text-gray-400 my-auto space-y-2">
                    <p className="text-xs">No query history yet.</p>
                    <p className="text-[10px] max-w-xs mx-auto">
                      "What is my top salesperson by revenue?", "Which category has the highest average discounts?"
                    </p>
                  </div>
                ) : (
                  chatHistory.map((msg) => {
                    const isUser = msg.role === 'user';
                    return (
                      <div
                        key={msg.id}
                        className={`max-w-[75%] rounded-2xl px-4 py-2.5 leading-relaxed text-xs font-medium ${
                          isUser
                            ? 'bg-primary-600 text-white rounded-tr-none self-end shadow-xs'
                            : 'bg-gray-100 dark:bg-gray-800 text-gray-850 dark:text-gray-200 rounded-tl-none self-start shadow-xs border dark:border-gray-700/50'
                        }`}
                      >
                        {msg.content}
                      </div>
                    );
                  })
                )}
                {isChatLoading && (
                  <div className="bg-gray-100 dark:bg-gray-800 text-gray-500 rounded-2xl rounded-tl-none px-4 py-2.5 text-xs font-medium self-start flex items-center gap-2 border dark:border-gray-700/50">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Claude is analyzing your dataset...
                  </div>
                )}
              </div>

              {/* Chat Input form */}
              <form onSubmit={handleChatSubmit} className="p-3 border-t border-gray-150 dark:border-gray-850 bg-gray-50 dark:bg-gray-950 flex items-center gap-2 rounded-b-2xl">
                <input
                  type="text"
                  placeholder={readOnly ? 'Chat is disabled on read-only shared links' : 'Ask a question about this dataset...'}
                  value={chatQuestion}
                  onChange={(e) => setChatQuestion(e.target.value)}
                  className="grow bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-xl px-4 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white disabled:opacity-60"
                  disabled={readOnly || isChatLoading}
                />
                <button
                  type="submit"
                  disabled={readOnly || isChatLoading || !chatQuestion.trim()}
                  className="p-2 bg-primary-650 hover:bg-primary-750 text-white rounded-xl transition-colors disabled:opacity-50 shrink-0 shadow-xs"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
