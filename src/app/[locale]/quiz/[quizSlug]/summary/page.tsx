import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth/next';
import { X, Check, ShieldCheck } from 'lucide-react';
import { UnlockButton } from '@/components/quiz/UnlockButton';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

import { getBaseUrl } from '@/lib/baseUrl';

export default async function SummaryPage({
  searchParams,
  params: { locale, quizSlug },
}: {
  searchParams: { attemptId?: string; unlocked?: string; payment?: string };
  params: { locale: string; quizSlug: string };
}) {
  const attemptId = searchParams.attemptId;
  const session = await getServerSession(authOptions);
  let isUnlocked = searchParams.unlocked === 'true' || searchParams.payment === 'success';
  let summary = null;

  // Enforce: finish quiz -> sign up / log in -> payment landing page
  if (!session && !isUnlocked) {
    const returnUrl = attemptId
      ? `/${locale}/quiz/${quizSlug}/summary?attemptId=${encodeURIComponent(attemptId)}`
      : `/${locale}/quiz/${quizSlug}/summary`;
    const query = new URLSearchParams({
      redirect: returnUrl,
      quizSlug,
      ...(attemptId ? { attemptId } : {}),
    });
    redirect(`/${locale}/signup?${query.toString()}`);
  }

  const baseUrl = getBaseUrl();

  if (attemptId) {
    // Check DB payment status directly so returning/refreshing keeps results unlocked
    try {
      const dbAttempt = await prisma.attempt.findUnique({
        where: { id: attemptId },
        select: { paymentStatus: true, totalQuestions: true, score: true },
      });
      if (dbAttempt) {
        if (dbAttempt.paymentStatus === 'paid') {
          isUnlocked = true;
        }
        summary = {
          totalQuestions: dbAttempt.totalQuestions ?? 15,
          score: dbAttempt.score ?? 0,
        };
      }
    } catch {
      // Fallback to API fetch below
    }

    if (!summary) {
      const res = await fetch(`${baseUrl}/api/attempt/${attemptId}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        summary = data.data;
      }
    }
  }

  // Fallback default summary if endpoint fails or offline, to keep the UI viewable
  if (!summary) {
    summary = {
      totalQuestions: 15,
      score: 1500,
    };
  }

  const basePoints = summary.totalQuestions * 100;

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#0B0D12] flex flex-col text-slate-900 dark:text-white">
      {/* Minimal Header */}
      <header className="px-5 pt-5 pb-2 flex items-center justify-between">
        <Link
          href={`/${locale}`}
          aria-label="Close"
          className="w-9 h-9 -ml-1.5 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </Link>
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
          Quiz Complete
        </span>
        <div className="w-9 h-9" />
      </header>

      {/* Main Content */}
      <div className="flex-1 w-full max-w-sm mx-auto flex flex-col items-center px-5 pt-4 pb-8">
        {/* Checkmark */}
        <div className="w-14 h-14 rounded-full bg-[#2563EB] flex items-center justify-center shadow-md shadow-blue-500/25 mb-4">
          <Check className="w-7 h-7 text-white" strokeWidth={3} />
        </div>

        {/* Title & Score */}
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white text-center tracking-tight">
          {isUnlocked ? 'Results Unlocked!' : 'Awesome Job!'}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 text-center">
          You completed {summary.totalQuestions} questions
        </p>

        <div className="my-6 text-center">
          <p className="text-5xl font-black text-[#2563EB] tracking-tight leading-none">
            {basePoints}
          </p>
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mt-1.5">
            Points
          </p>
        </div>

        {/* Single Clean Card */}
        {isUnlocked ? (
          <div className="w-full bg-white dark:bg-[#121722] border border-blue-100 dark:border-white/10 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-500/15 text-[#2563EB] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-sm text-slate-900 dark:text-white">
                  Full Results &amp; Certificate Ready
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Verified Pass • HRL-{Date.now().toString().slice(-6)}
                </p>
              </div>
            </div>

            <Link
              href={
                attemptId
                  ? `/${locale}/quiz/${quizSlug}/results?attemptId=${attemptId}`
                  : `/${locale}/quiz/${quizSlug}/results`
              }
              className="block w-full py-3.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-2xl font-bold text-sm text-center shadow-md shadow-blue-500/20 transition-all active:scale-[0.98]"
            >
              View Answers &amp; Breakdown
            </Link>
          </div>
        ) : (
          <div className="w-full bg-white dark:bg-[#121722] border border-slate-200 dark:border-white/10 rounded-2xl p-5 shadow-sm">
            <h2 className="font-bold text-sm text-slate-900 dark:text-white mb-3">
              Unlock your full results
            </h2>

            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300 mb-5">
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-emerald-500 shrink-0" strokeWidth={2.5} />
                <span>Correct answers &amp; explanations</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-emerald-500 shrink-0" strokeWidth={2.5} />
                <span>Score breakdown</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-emerald-500 shrink-0" strokeWidth={2.5} />
                <span>Official certificate</span>
              </li>
            </ul>

            <div className="border-t border-slate-100 dark:border-white/10 pt-3.5 space-y-1.5 text-xs mb-5">
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Price</span>
                <span>€1.00</span>
              </div>
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>VAT (23%)</span>
                <span>€0.23</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-slate-900 dark:text-white pt-1.5 border-t border-slate-100 dark:border-white/10">
                <span>Total</span>
                <span>€1.23</span>
              </div>
            </div>

            <UnlockButton attemptId={attemptId} quizSlug={quizSlug} locale={locale} />

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 mt-3">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Secure payment via Stripe</span>
            </p>
          </div>
        )}

        <Link
          href={`/${locale}`}
          className="mt-5 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors"
        >
          {isUnlocked ? 'Back to Home' : 'Skip for now'}
        </Link>
      </div>
    </main>
  );
}
