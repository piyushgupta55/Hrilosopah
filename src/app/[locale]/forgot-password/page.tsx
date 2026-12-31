'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import { Mail, ArrowRight, CheckCircle2 } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordPage() {
  const router = useRouter();
  const params = useParams() || {};
  const locale = (params.locale as string) || 'en';

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedEmail) {
      setError('Please enter your email address.');
      return;
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccessMessage('');

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, locale }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error || 'Could not process your request. Please try again.');
        setLoading(false);
        return;
      }

      setSuccessMessage(
        data.message ||
          'If an account exists for that email address, we have sent a password reset link.'
      );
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
        <p className="text-white/90 font-medium text-[15px] tracking-wide">Account Recovery</p>
      </div>
    </div>
  );

  return (
    <AuthLayout headerContent={Header} onBack={() => router.back()}>
      <div className="flex flex-col flex-1">
        <h2 className="text-[28px] font-extrabold text-[#111827] mb-2 tracking-tight">
          Forgot Password
        </h2>
        <p className="text-[#4B5563] text-[15px] leading-relaxed mb-8">
          Enter the email linked to your account and we&apos;ll help you reset your password.
        </p>

        {successMessage ? (
          <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 space-y-3">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <p className="text-sm font-medium leading-relaxed">{successMessage}</p>
            </div>
            <Link
              href={`/${locale}/login`}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 hover:underline pt-1"
            >
              Back to Log In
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
              <label className="text-[14px] font-bold text-[#111827]">Email</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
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
              <span>{loading ? 'Sending...' : 'Send Reset Link'}</span>
              {!loading && (
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              )}
            </button>
          </form>
        )}

        <div className="mt-auto pt-6 text-center text-[15px] font-medium text-gray-500">
          Remember your password?{' '}
          <Link href={`/${locale}/login`} className="text-blue-600 font-bold hover:underline">
            Log in
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
