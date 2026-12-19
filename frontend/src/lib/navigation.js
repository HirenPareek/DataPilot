import {
  LayoutDashboard,
  FileBarChart,
  Database,
  Sparkles,
  Settings,
  Users,
  CreditCard,
} from 'lucide-react';

export const mainNav = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/reports', label: 'Reports', icon: FileBarChart },
  { to: '/data-sources', label: 'Data Sources', icon: Database },
  { to: '/insights', label: 'AI Insights', icon: Sparkles },
];

export const settingsNav = [
  { to: '/settings', label: 'Profile', icon: Settings, end: true },
  { to: '/settings/team', label: 'Team', icon: Users },
  { to: '/settings/billing', label: 'Billing', icon: CreditCard },
];
