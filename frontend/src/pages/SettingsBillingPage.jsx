import { Link } from 'react-router-dom';
import PageTitle from '../components/PageTitle';
import Button from '../components/ui/Button';
import { useAuth } from '../hooks/useAuth';
import { CreditCard, Zap } from 'lucide-react';

const PLANS = {
  FREE: { name: 'Free', price: '$0', color: 'gray' },
  PRO: { name: 'Pro', price: '$29/mo', color: 'primary' },
  ENTERPRISE: { name: 'Enterprise', price: '$99/mo', color: 'purple' },
};

export default function SettingsBillingPage() {
  const { organization } = useAuth();
  const plan = PLANS[organization?.plan] || PLANS.FREE;

  return (
    <>
      <PageTitle title="Billing" description="Manage your subscription and billing" />
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Billing</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Manage your subscription</p>
      </div>

      <div className="max-w-2xl space-y-6">
        <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-100 dark:bg-primary-950">
                <CreditCard className="h-5 w-5 text-primary-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {plan.name} Plan
                </h2>
                <p className="text-sm text-gray-500">{plan.price}</p>
              </div>
            </div>
            {organization?.plan === 'FREE' && (
              <Link to="/pricing">
                <Button size="sm">
                  <Zap className="h-4 w-4" />
                  Upgrade
                </Button>
              </Link>
            )}
          </div>

          {organization?.plan !== 'FREE' && (
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-800">
              <p className="text-sm text-gray-500">Next billing date: —</p>
              <Button variant="outline" size="sm" className="mt-3" disabled>
                Manage billing
              </Button>
              <p className="text-xs text-gray-400 mt-2">Stripe billing portal coming in Phase 11.</p>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center dark:border-gray-700">
          <p className="text-sm text-gray-500">
            Stripe integration for checkout, webhooks, and invoices will be added in the billing phase.
          </p>
          <Link to="/pricing" className="inline-block mt-3 text-sm text-primary-600 hover:text-primary-700 font-medium">
            View all plans
          </Link>
        </div>
      </div>
    </>
  );
}
