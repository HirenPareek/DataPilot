import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Invalid verification link');
      return;
    }

    api
      .post('/auth/verify-email', { token })
      .then((data) => {
        setStatus('success');
        setMessage(data.message);
      })
      .catch((err) => {
        setStatus('error');
        setMessage(err.message || 'Verification failed');
      });
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-gray-50 dark:bg-gray-950">
      <div className="max-w-md w-full text-center space-y-6">
        {status === 'loading' && (
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
            <p className="text-gray-600">Verifying your email...</p>
          </div>
        )}

        {status === 'success' && (
          <>
            <Alert variant="success">{message}</Alert>
            <Link to="/dashboard">
              <Button>Go to Dashboard</Button>
            </Link>
          </>
        )}

        {status === 'error' && (
          <>
            <Alert>{message}</Alert>
            <Link to="/login" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
              Back to login
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
