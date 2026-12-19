import PageTitle from '../components/PageTitle';
import EmptyState from '../components/ui/EmptyState';
import { Sparkles } from 'lucide-react';

export default function InsightsPage() {
  return (
    <>
      <PageTitle title="AI Insights" description="AI-generated insights from your data" />
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">AI Insights</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Auto-generated insights powered by Claude
        </p>
      </div>

      <EmptyState
        icon={Sparkles}
        title="No insights yet"
        description="Upload data and create a dashboard to generate AI-powered insights automatically."
      />
    </>
  );
}
