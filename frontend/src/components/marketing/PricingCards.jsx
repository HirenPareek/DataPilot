import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import Button from '../ui/Button';

export const PRICING_TIERS = [
  {
    name: 'Free',
    price: '$0',
    period: 'forever',
    description: 'Perfect for solo founders getting started',
    features: [
      '1 user',
      '3 file uploads (10MB max)',
      '3 dashboards',
      '5 AI queries/month',
      'Basic charts',
    ],
    cta: 'Start for free',
    to: '/signup',
    highlighted: false,
  },
  {
    name: 'Pro',
    price: '$29',
    period: '/month',
    description: 'For growing teams that need more power',
    features: [
      '5 users',
      'Unlimited uploads (50MB max)',
      'Unlimited dashboards',
      'Unlimited AI queries',
      'Shareable links',
      'PDF export',
    ],
    cta: 'Start Pro trial',
    to: '/signup',
    highlighted: true,
  },
  {
    name: 'Enterprise',
    price: '$99',
    period: '/month',
    description: 'For organizations with advanced needs',
    features: [
      'Unlimited users',
      'Unlimited uploads (500MB max)',
      'Everything in Pro',
      'Priority support',
      'API access',
      'Custom branding',
    ],
    cta: 'Contact sales',
    to: '/signup',
    highlighted: false,
  },
];

export default function PricingCards({ showAllFeatures = true }) {
  return (
    <div className="grid gap-8 md:grid-cols-3 max-w-5xl mx-auto">
      {PRICING_TIERS.map((tier) => (
        <div
          key={tier.name}
          className={`relative rounded-2xl border p-8 ${
            tier.highlighted
              ? 'border-primary-500 bg-white shadow-xl shadow-primary-100 dark:bg-gray-900 dark:shadow-primary-950 ring-2 ring-primary-500'
              : 'border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900'
          }`}
        >
          {tier.highlighted && (
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary-600 px-3 py-1 text-xs font-semibold text-white">
              Most popular
            </span>
          )}
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{tier.name}</h3>
          <div className="mt-4 flex items-baseline gap-1">
            <span className="text-4xl font-bold text-gray-900 dark:text-white">{tier.price}</span>
            <span className="text-gray-500 text-sm">{tier.period}</span>
          </div>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{tier.description}</p>

          {showAllFeatures && (
            <ul className="mt-6 space-y-3">
              {tier.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-300">
                  <Check className="h-4 w-4 text-primary-600 shrink-0 mt-0.5" />
                  {f}
                </li>
              ))}
            </ul>
          )}

          <Link to={tier.to} className="block mt-8">
            <Button
              variant={tier.highlighted ? 'primary' : 'outline'}
              className="w-full"
            >
              {tier.cta}
            </Button>
          </Link>
        </div>
      ))}
    </div>
  );
}
