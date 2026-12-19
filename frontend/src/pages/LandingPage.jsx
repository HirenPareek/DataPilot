import { Link } from 'react-router-dom';
import {
  Upload,
  Sparkles,
  Users,
  BarChart3,
  Bell,
  FileDown,
  ArrowRight,
} from 'lucide-react';
import PageTitle from '../components/PageTitle';
import Button from '../components/ui/Button';
import PricingCards from '../components/marketing/PricingCards';

const FEATURES = [
  { icon: Upload, title: 'Upload CSV', description: 'Drag and drop CSV or Excel files. We parse columns, detect types, and get you analyzing in seconds.' },
  { icon: Sparkles, title: 'AI Insights', description: 'Claude analyzes your data and surfaces 8 actionable insights automatically — no SQL required.' },
  { icon: Users, title: 'Team Sharing', description: 'Invite teammates, assign roles, and share read-only dashboard links with stakeholders.' },
  { icon: BarChart3, title: 'Beautiful Charts', description: 'Revenue trends, category breakdowns, scatter plots, and more — all interactive and filterable.' },
  { icon: Bell, title: 'Alerts', description: 'Set metric thresholds and get emailed when revenue drops or KPIs cross your limits.' },
  { icon: FileDown, title: 'Export PDF', description: 'Export dashboards as PDF or raw data as CSV. Schedule weekly reports on Pro plans.' },
];

const STEPS = [
  { step: '01', title: 'Upload', description: 'Drop your CSV or connect your first dataset. We handle parsing and validation.' },
  { step: '02', title: 'Analyze', description: 'Get instant KPIs, charts across 5 tabs, and AI-generated insights from Claude.' },
  { step: '03', title: 'Act', description: 'Share dashboards, set alerts, export reports, and make data-driven decisions.' },
];

export default function LandingPage() {
  return (
    <>
      <PageTitle
        title="DataPilot"
        description="Turn your startup data into decisions. Upload CSV, get AI insights, and share dashboards with your team."
      />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary-50 via-white to-purple-50 dark:from-gray-950 dark:via-gray-950 dark:to-primary-950" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:py-32">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <span className="inline-block rounded-full bg-primary-100 px-3 py-1 text-xs font-semibold text-primary-700 dark:bg-primary-950 dark:text-primary-300 mb-6">
                Analytics for startups
              </span>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 dark:text-white leading-tight">
                Turn your startup data into{' '}
                <span className="text-primary-600">decisions</span>
              </h1>
              <p className="mt-6 text-lg text-gray-600 dark:text-gray-400 max-w-lg">
                Upload CSV files, get AI-powered insights, and share beautiful dashboards with your team — no data science degree required.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-4">
                <Link to="/signup">
                  <Button size="lg">
                    Start for free
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <a href="#features">
                  <Button size="lg" variant="outline">See features</Button>
                </a>
              </div>
              <p className="mt-4 text-sm text-gray-500">Free forever. No credit card required.</p>
            </div>

            <div className="relative">
              <div className="rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-900 overflow-hidden">
                <div className="flex items-center gap-2 border-b border-gray-200 px-4 py-3 dark:border-gray-700">
                  <div className="h-3 w-3 rounded-full bg-red-400" />
                  <div className="h-3 w-3 rounded-full bg-yellow-400" />
                  <div className="h-3 w-3 rounded-full bg-green-400" />
                  <span className="ml-2 text-xs text-gray-400">dashboard — DataPilot</span>
                </div>
                <div className="p-6 space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    {['Revenue', 'Profit', 'Orders'].map((label) => (
                      <div key={label} className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800">
                        <div className="text-[10px] font-medium text-gray-500 dark:text-gray-400 mb-2">{label}</div>
                        <div className="h-4 w-16 rounded bg-gray-200 dark:bg-gray-700" />
                      </div>
                    ))}
                  </div>
                  <div className="h-32 rounded-lg bg-gradient-to-t from-primary-100 to-primary-50 dark:from-primary-950 dark:to-gray-800 flex items-center justify-center px-4">
                    <span className="text-xs font-medium text-primary-700 dark:text-primary-300">
                      Upload a CSV or Excel file to see your charts
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <div className="flex-1 h-14 rounded-lg bg-gray-50 border border-gray-200 p-3 dark:bg-gray-800 dark:border-gray-700">
                      <div className="h-2.5 w-24 rounded bg-gray-200 dark:bg-gray-700" />
                    </div>
                    <div className="flex-1 h-14 rounded-lg bg-gray-50 border border-gray-200 p-3 dark:bg-gray-800 dark:border-gray-700">
                      <div className="h-2.5 w-20 rounded bg-gray-200 dark:bg-gray-700" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 sm:py-28 bg-white dark:bg-gray-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
              Everything you need to understand your data
            </h2>
            <p className="mt-4 text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              From upload to insight in minutes. Built for founders and small teams.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="rounded-xl border border-gray-200 p-6 hover:border-primary-300 hover:shadow-md transition-all dark:border-gray-800 dark:hover:border-primary-700"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary-100 dark:bg-primary-950 mb-4">
                  <Icon className="h-6 w-6 text-primary-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 sm:py-28 bg-gray-50 dark:bg-gray-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">How it works</h2>
            <p className="mt-4 text-gray-600 dark:text-gray-400">Three steps from raw data to action</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {STEPS.map(({ step, title, description }) => (
              <div key={step} className="text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary-600 text-white text-lg font-bold">
                  {step}
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">{title}</h3>
                <p className="text-gray-600 dark:text-gray-400">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 sm:py-28 bg-gray-50 dark:bg-gray-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
              Simple, transparent pricing
            </h2>
            <p className="mt-4 text-gray-600 dark:text-gray-400">Start free, upgrade when you grow</p>
          </div>
          <PricingCards />
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 auth-gradient">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Ready to turn data into decisions?
          </h2>
          <p className="text-lg text-indigo-100 mb-8">
            Join founders who ship faster with data-backed insights.
          </p>
          <Link to="/signup">
            <Button size="lg" className="bg-white text-primary-700 hover:bg-gray-100">
              Start for free
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>
    </>
  );
}
