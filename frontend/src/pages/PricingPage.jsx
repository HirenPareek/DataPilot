import PageTitle from '../components/PageTitle';
import PricingCards from '../components/marketing/PricingCards';

export default function PricingPage() {
  return (
    <>
      <PageTitle title="Pricing" description="Simple, transparent pricing for DataPilot" />
      <div className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 text-center mb-16">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white">Pricing</h1>
          <p className="mt-4 text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            Choose the plan that fits your team. Upgrade or downgrade anytime.
          </p>
        </div>
        <PricingCards />
      </div>
    </>
  );
}
