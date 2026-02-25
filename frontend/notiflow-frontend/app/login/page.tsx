'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { authApi } from '../../lib/api/auth';
import { tokenManager } from '../../lib/auth/token';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await authApi.login({ email, password });
      tokenManager.set(response.accessToken);

      const role = tokenManager.getRole();
      router.push(role === 'ADMIN' ? '/admin' : '/inbox');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-white">
      {/* LEFT – FORM */}
      <div className="flex w-full lg:w-1/2 items-center justify-center px-8">
        <div className="w-full max-w-sm">
          {/* Heading */}
          <div className="mb-10">
            <h1 className="text-[32px] leading-tight font-semibold text-gray-900 mb-3">
              Ready to start your journey?
            </h1>
            <p className="text-sm text-gray-500 leading-relaxed max-w-xs">
              Sign in to access your notification dashboard and stay connected
              with real-time updates.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-10">
            <div className="space-y-8">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                required
                className="
                  w-full bg-transparent
                  border-0 border-b border-gray-300
                  py-2.5 text-sm text-gray-900
                  placeholder-gray-400
                  focus:outline-none focus:border-sky-400
                  transition-colors
                "
              />

              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                required
                className="
                  w-full bg-transparent
                  border-0 border-b border-gray-300
                  py-2.5 text-sm text-gray-900
                  placeholder-gray-400
                  focus:outline-none focus:border-sky-400
                  transition-colors
                "
              />
            </div>

            {error && (
              <p className="text-sm text-red-500">{error}</p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="
                w-full h-11 rounded-full
                bg-sky-300 hover:bg-sky-400
                text-white text-sm font-medium
                shadow-sm
                transition-all
                disabled:opacity-60
              "
            >
              {isLoading ? 'Signing in…' : 'Sign in'}
            </button>

            <p className="text-center text-sm text-gray-500">
              Don’t have an account?{' '}
              <Link href="/signup" className="text-sky-400 hover:text-sky-500">
                Sign up
              </Link>
            </p>
          </form>
        </div>
      </div>

      {/* RIGHT – ILLUSTRATION */}
      <div className="hidden lg:flex w-1/2 items-center justify-center">
        <div className="max-w-xl text-center">
          {/* Replace SVG later with real illustration */}
          <svg
            viewBox="0 0 400 300"
            className="w-full h-auto"
            aria-hidden
          >
            <rect width="400" height="300" fill="#F8FAFC" />
            <circle cx="200" cy="150" r="22" fill="#94A3B8" />
            <circle cx="80" cy="80" r="12" fill="#64748B" />
            <circle cx="80" cy="150" r="12" fill="#64748B" />
            <circle cx="80" cy="220" r="12" fill="#64748B" />
            <line x1="95" y1="80" x2="175" y2="140" stroke="#CBD5E1" strokeWidth="2" />
            <line x1="95" y1="150" x2="175" y2="150" stroke="#CBD5E1" strokeWidth="2" />
            <line x1="95" y1="220" x2="175" y2="160" stroke="#CBD5E1" strokeWidth="2" />
          </svg>

          <div className="mt-8">
            <h3 className="text-lg font-medium text-gray-700 mb-2">
              Event-Driven Notifications
            </h3>
            <p className="text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
              Seamlessly distribute system events and alerts to connected users
              in real time.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
