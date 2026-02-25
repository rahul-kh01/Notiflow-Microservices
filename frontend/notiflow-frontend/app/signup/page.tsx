'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { authApi } from '../../lib/api/auth';

export default function SignupPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!agreedToTerms) {
      setError('Please agree to the terms and conditions');
      return;
    }

    setIsLoading(true);

    try {
      await authApi.signup({ email, password });
      router.push('/login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Signup failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Column - Form */}
      <div className="flex-1 flex items-center justify-center px-8 py-12 lg:px-12">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <h1 className="text-3xl font-semibold text-gray-900 mb-3">
              Ready to start your journey?
            </h1>
            <p className="text-sm text-gray-600 max-w-xs leading-relaxed">
              Create your account to access real-time notifications and stay connected with important updates.
            </p>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="space-y-6">
              <div>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full px-0 py-3 text-base border-0 border-b border-gray-300 bg-transparent focus:outline-none focus:border-sky-400 transition-colors"
                  required
                />
              </div>

              <div>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full px-0 py-3 text-base border-0 border-b border-gray-300 bg-transparent focus:outline-none focus:border-sky-400 transition-colors"
                  required
                  minLength={6}
                />
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <input
                id="terms"
                type="checkbox"
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="mt-1 w-4 h-4 text-sky-400 border-gray-300 rounded focus:ring-sky-400"
              />
              <label htmlFor="terms" className="text-sm text-gray-600 leading-relaxed">
                I agree to the{' '}
                <Link href="#" className="text-sky-400 hover:text-sky-500">
                  terms and conditions
                </Link>
              </label>
            </div>

            {error && (
              <div className="text-sm text-red-600">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 bg-sky-300 text-white text-base font-medium rounded-full hover:bg-sky-400 disabled:opacity-50 transition-colors"
            >
              {isLoading ? 'Creating account...' : 'Create Account'}
            </button>

            <div className="text-center">
              <p className="text-sm text-gray-600">
                Already have an account?{' '}
                <Link href="/login" className="text-sky-400 hover:text-sky-500">
                  Sign in
                </Link>
              </p>
            </div>
          </form>
        </div>
      </div>

      {/* Right Column - Illustration */}
      <div className="hidden lg:flex flex-1 bg-gray-50 items-center justify-center p-12">
        <div className="max-w-lg">
          <svg viewBox="0 0 400 300" className="w-full h-auto">
            <rect width="400" height="300" fill="#f8fafc"/>
            <circle cx="200" cy="150" r="20" fill="#94a3b8" opacity="0.8"/>
            <circle cx="80" cy="80" r="12" fill="#64748b"/>
            <circle cx="80" cy="150" r="12" fill="#64748b"/>
            <circle cx="80" cy="220" r="12" fill="#64748b"/>
            <line x1="92" y1="80" x2="180" y2="140" stroke="#cbd5e1" strokeWidth="2"/>
            <line x1="92" y1="150" x2="180" y2="150" stroke="#cbd5e1" strokeWidth="2"/>
            <line x1="92" y1="220" x2="180" y2="160" stroke="#cbd5e1" strokeWidth="2"/>
            <circle cx="320" cy="60" r="10" fill="#7dd3fc"/>
            <circle cx="320" cy="100" r="10" fill="#7dd3fc"/>
            <circle cx="320" cy="140" r="10" fill="#7dd3fc"/>
            <circle cx="320" cy="180" r="10" fill="#7dd3fc"/>
            <circle cx="320" cy="220" r="10" fill="#7dd3fc"/>
            <circle cx="320" cy="260" r="10" fill="#7dd3fc"/>
            <line x1="220" y1="140" x2="310" y2="60" stroke="#bae6fd" strokeWidth="2"/>
            <line x1="220" y1="145" x2="310" y2="100" stroke="#bae6fd" strokeWidth="2"/>
            <line x1="220" y1="150" x2="310" y2="140" stroke="#bae6fd" strokeWidth="2"/>
            <line x1="220" y1="155" x2="310" y2="180" stroke="#bae6fd" strokeWidth="2"/>
            <line x1="220" y1="160" x2="310" y2="220" stroke="#bae6fd" strokeWidth="2"/>
            <line x1="220" y1="165" x2="310" y2="260" stroke="#bae6fd" strokeWidth="2"/>
          </svg>
          
          <div className="mt-8 text-center">
            <h3 className="text-lg font-medium text-gray-700 mb-2">
              Event-Driven Notifications
            </h3>
            <p className="text-sm text-gray-500 leading-relaxed">
              Seamlessly distribute system events and alerts to all connected users in real-time
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}