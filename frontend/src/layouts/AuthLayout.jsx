import { Outlet } from 'react-router-dom';
import Logo from '../components/ui/Logo';

export default function AuthLayout() {
  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 auth-gradient items-center justify-center p-12">
        <div className="max-w-md text-white">
          <h1 className="text-4xl font-bold mb-4">Turn your startup data into decisions</h1>
          <p className="text-lg text-indigo-100 mb-8">
            Upload CSV files, get AI-powered insights, and share beautiful dashboards with your team.
          </p>
          <div className="space-y-4">
            {['Upload & analyze CSV data', 'AI-generated insights', 'Team collaboration'].map((item) => (
              <div key={item} className="flex items-center gap-3">
                <div className="h-2 w-2 rounded-full bg-white" />
                <span className="text-indigo-100">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-center px-6 py-12 lg:px-16 bg-white dark:bg-gray-950">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
