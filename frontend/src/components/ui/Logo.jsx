import { Link } from 'react-router-dom';
import { BarChart3 } from 'lucide-react';

export default function Logo({ className = '', linkTo = '/' }) {
  return (
    <Link to={linkTo} className={`inline-flex items-center gap-2 font-bold text-xl ${className}`}>
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600 text-white">
        <BarChart3 className="h-5 w-5" />
      </div>
      <span className="text-gray-900 dark:text-white">DataPilot</span>
    </Link>
  );
}
