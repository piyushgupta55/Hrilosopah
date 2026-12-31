'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { Lock, Eye, EyeOff, ArrowRight, CheckCircle2 } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';

function ResetPasswordForm() {
  const router = useRouter();
  const params = useParams() || {};
  const searchParams = useSearchParams();
  const locale = (params.locale as string) || 'en';
  const token = searchParams?.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!token) {
      setError('This reset link is missing or invalid. Please request a new one.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error || 'Could not reset password. Please request a new link.');
        setLoading(false);
        return;
      }

      setDone(true);
      setLoading(false);
    } catch {
      setError('A network error occurred. Please try again.');
      setLoading(false);
    }
  };

  const Header = (
    <div className="flex flex-col items-center justify-center w-full h-full pb-8">
      <div className="relative z-10 flex flex-col items-center">
        <div className="w-20 h-20 bg-gradient-to-tr from-gray-300 to-white rounded-full flex items-center justify-center shadow-[0_0_40px_rgba(255,255,255,0.2)] border-[5px] border-white/10 mb-4">
          <span className="text-4xl font-black text-gray-900 tracking-tighter">H</span>
        </div>
        <h1 className="text-4xl font-bold text-white tracking-tight mb-2">Hrilosopah</h1>
        <p className="text-white/90 font-medium text-[15px] tracking-wide">Set a New Password</p>
      </div>
    </div>
  );

  return (
    <AuthLayout headerContent={Header} onBack={() => router.back()}>
      <div className="flex flex-col flex-1">
        <h2 className="text-[28px] font-extrabold text-[#111827] mb-2 tracking-tight">
          Reset Password
        </h2>
        <p className="text-[#4B5563] text-[15px] leading-relaxed mb-8">
          Choose a new password for your Hrilosopah account.
        </p>

        {done ? (
          <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 space-y-3">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <p className="text-sm font-medium leading-relaxed">
                Your password has been updated! You can now log in with your new password.
              </p>
            </div>
            <Link
              href={`/${locale}/login`}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 hover:underline pt-1"
            >
              Go to Log In
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <form className="space-y-5" onSubmit={handleSubmit} noValidate>
            {error && (
              <div className="p-3 text-sm text-red-500 bg-red-50 border border-red-100 rounded-xl text-center">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[14px] font-bold text-[#111827]">New Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  className="w-full pl-11 pr-12 py-4 bg-white border border-border/80 rounded-[16px] focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 focus:outline-none transition-all placeholder:text-gray-400 text-[#111827] font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[14px] font-bold text-[#111827]">Confirm Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Repeat your new password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (error) setError('');
                  }}
                  className="w-full pl-11 pr-4 py-4 bg-white border border-border/80 rounded-[16px] focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 focus:outline-none transition-all placeholder:text-gray-400 text-[#111827] font-medium"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-[56px] rounded-[16px] bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-[17px] shadow-[0_8px_20px_rgba(37,99,235,0.3)] flex items-center justify-center space-x-2 hover:opacity-90 active:scale-[0.98] transition-all group disabled:opacity-70"
            >
              <span>{loading ? 'Updating...' : 'Reset Password'}</span>
              {!loading && (
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              )}
            </button>
          </form>
        )}

        <div className="mt-auto pt-6 text-center text-[15px] font-medium text-gray-500">
          Need a new link?{' '}
          <Link
            href={`/${locale}/forgot-password`}
            className="text-blue-600 font-bold hover:underline"
          >
            Request reset
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full bg-white flex items-center justify-center text-gray-500 text-sm">
          Loading...
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
