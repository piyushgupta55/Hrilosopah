import React from 'react';
import Link from 'next/link';
import { BottomNav } from '@/components/home/BottomNav';
import { Zap, Clock, HelpCircle, Gift, Brain, Bot, Bitcoin, Code, BookOpen } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const cardGradients = [
  'from-purple-600 to-indigo-600',
  'from-blue-500 to-cyan-600',
  'from-emerald-500 to-teal-600',
  'from-violet-500 to-purple-600',
  'from-amber-500 to-orange-600',
  'from-rose-500 to-pink-600',
];

const getCategoryIcon = (category: string, title: string) => {
  const text = `${category} ${title}`.toLowerCase();
  if (text.includes('crypto') || text.includes('bitcoin') || text.includes('block')) return Bitcoin;
  if (
    text.includes('code') ||
    text.includes('python') ||
    text.includes('js') ||
    text.includes('web')
  )
    return Code;
  if (text.includes('machine') || text.includes('ml') || text.includes('bot')) return Bot;
  if (text.includes('ai') || text.includes('intel') || text.includes('gpt')) return Brain;
  return BookOpen;
};

export default async function PlayPage({ params: { locale } }: { params: { locale: string } }) {
  const session = await getServerSession(authOptions);
  const userEmail = session?.user?.email || '';

  const [userAttempts, dbQuizzes, t, tHome, tCards] = await Promise.all([
    userEmail
      ? prisma.attempt.findMany({
          where: {
            email: userEmail,
            completedAt: { not: null },
          },
          select: {
            score: true,
            totalQuestions: true,
            completedAt: true,
            quiz: {
              select: {
                slug: true,
              },
            },
          },
        })
      : Promise.resolve([]),
    prisma.quiz.findMany({
      where: {
        isActive: true,
      },
      select: {
        id: true,
        slug: true,
        category: true,
        difficulty: true,
        translations: {
          where: { locale: locale as any },
          take: 1,
          select: { title: true },
        },
        _count: {
          select: { questions: true },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    }),
    getTranslations('Play'),
    getTranslations('Home'),
    getTranslations('Cards'),
  ]);

  const completedTodayCount = userAttempts.filter((a) => {
    if (!a.completedAt) return false;
    const d = new Date(a.completedAt);
    const today = new Date();
    return (
      d.getFullYear() === today.getFullYear() &&
      d.getMonth() === today.getMonth() &&
      d.getDate() === today.getDate()
    );
  }).length;

  const getQuizProgress = (slug: string, totalQuestionsCount: number = 15) => {
    const attemptsForQuiz = userAttempts.filter((a) => a.quiz?.slug === slug);
    if (attemptsForQuiz.length === 0) return { score: 0, total: totalQuestionsCount, pct: 0 };
    const bestAttempt = attemptsForQuiz.reduce((max, curr) =>
      (curr.score || 0) > (max.score || 0) ? curr : max
    );
    const score = bestAttempt.score || 0;
    const total = bestAttempt.totalQuestions || totalQuestionsCount || 15;
    const pct = Math.round((score / total) * 100);
    return { score, total, pct };
  };

  return (
    <div
      className="flex-1 w-full bg-[#F8F9FA] pt-4 flex flex-col overflow-y-auto overflow-x-hidden relative"
      style={{ paddingBottom: 'calc(5.5rem + env(safe-area-inset-bottom))' }}
    >
      {/* Header */}
      <div className="px-5 w-full flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Quizzes</h1>
        <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-full shadow-sm border border-gray-100">
          <Zap className="w-4 h-4 text-orange-400 fill-orange-400" />
          <span className="text-sm font-bold text-gray-900">{completedTodayCount}/5</span>
        </div>
      </div>

      {/* Build Up Section */}
      <div className="w-full mb-8">
        <div className="px-5 flex items-center justify-between mb-1">
          <h3 className="font-bold text-gray-900 text-lg">{t('buildUp')}</h3>
          <button className="text-blue-600 text-sm font-semibold hover:text-blue-700">
            {tHome('seeAll')}
          </button>
        </div>
        <p className="px-5 text-gray-500 text-sm mb-4">{t('buildUpSubtitle')}</p>

        <div className="w-full overflow-x-auto no-scrollbar pl-5 pr-5 pb-2">
          <div className="flex items-center gap-4">
            {dbQuizzes.map((quiz, idx) => {
              const IconComp = getCategoryIcon(quiz.category, quiz.slug);
              const gradient = cardGradients[idx % cardGradients.length];
              const displayTitle =
                quiz.translations?.[0]?.title ||
                quiz.slug
                  .split('-')
                  .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
                  .join(' ');

              const totalQs = quiz._count.questions || 0;
              const hasQuestions = totalQs > 0;
              const prog = getQuizProgress(quiz.slug, totalQs);
              const levelNum =
                quiz.difficulty === 'advanced' ? 3 : quiz.difficulty === 'intermediate' ? 2 : 1;

              return (
                <Link key={quiz.id} href={`/${locale}/quiz/${quiz.slug}`}>
                  <div
                    className={`w-44 h-60 rounded-2xl bg-gradient-to-br ${gradient} p-4 text-white flex flex-col relative overflow-hidden shadow-md shrink-0 hover:shadow-lg transition-all hover:-translate-y-0.5`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-3">
                      <span className="bg-white/25 backdrop-blur-md rounded-full px-2.5 py-1 text-[10px] font-black capitalize tracking-wide shadow-sm">
                        {quiz.difficulty || 'beginner'}
                      </span>
                      {!hasQuestions && (
                        <span className="bg-amber-400/40 text-white rounded-full px-2 py-0.5 text-[9px] font-extrabold">
                          Soon
                        </span>
                      )}
                    </div>
                    <div className="self-center mb-3 mt-1 flex items-center justify-center">
                      <IconComp
                        className="w-12 h-12 text-white/90 drop-shadow-sm"
                        strokeWidth={1.5}
                      />
                    </div>
                    <h4 className="font-extrabold text-sm leading-tight mt-auto mb-2 line-clamp-2">
                      {displayTitle}
                    </h4>
                    <div className="w-full">
                      <div className="flex justify-between items-center text-[10px] font-bold mb-1 text-white/90">
                        <span>
                          {hasQuestions ? `${prog.score} / ${prog.total}` : 'Coming Soon'}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-black/20 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-white rounded-full transition-all duration-300"
                          style={{ width: `${hasQuestions ? prog.pct : 0}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* This or That Section */}
      <div className="px-5 w-full mb-8">
        <div className="flex items-center justify-between mb-1">
          <h3 className="font-bold text-gray-900 text-lg">{t('thisOrThat')}</h3>
          <button className="text-blue-600 text-sm font-semibold hover:text-blue-700">
            {tHome('seeAll')}
          </button>
        </div>
        <p className="text-gray-500 text-sm mb-4">{t('thisOrThatSubtitle')}</p>

        <div className="flex flex-col gap-3">
          <Link href={`/${locale}/quiz/ai-or-human`}>
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 flex items-center gap-4 hover:shadow-md transition-shadow">
              <div className="w-14 h-14 rounded-[14px] bg-[#EEF2FF] flex items-center justify-center shrink-0 relative">
                <Brain className="w-7 h-7 text-indigo-600" strokeWidth={1.5} />
                <div className="absolute -bottom-1 -right-1 bg-white rounded-full w-5 h-5 flex items-center justify-center shadow-sm">
                  <HelpCircle className="w-3 h-3 text-blue-600" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-gray-900 text-sm truncate mb-1">
                  {tCards('aiOrHuman')}
                </h4>
                <p className="text-gray-500 text-xs">{tCards('questionsCount', { count: 10 })}</p>
              </div>
            </div>
          </Link>

          <Link href={`/${locale}/quiz/crypto-fact-myth`}>
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 flex items-center gap-4 hover:shadow-md transition-shadow">
              <div className="w-14 h-14 rounded-[14px] bg-[#E0F2FE] flex items-center justify-center shrink-0 text-[#3B82F6] relative">
                <Bitcoin className="w-8 h-8" strokeWidth={1.8} />
                <div className="absolute -bottom-1 -right-1 bg-white rounded-full w-5 h-5 flex items-center justify-center shadow-sm">
                  <HelpCircle className="w-3 h-3 text-[#3B82F6]" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-gray-900 text-sm truncate mb-1">
                  {tCards('cryptoFactMyth')}
                </h4>
                <p className="text-gray-500 text-xs">{tCards('questionsCount', { count: 10 })}</p>
              </div>
            </div>
          </Link>
        </div>
      </div>

      {/* Daily Challenge */}
      <div className="px-5 w-full mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-gray-900 text-lg">{t('dailyChallenge')}</h3>
          <div className="flex items-center gap-1.5 text-blue-600">
            <Clock className="w-4 h-4" />
            <span className="text-xs font-bold">{t('timeLeft', { time: '23h 15m' })}</span>
          </div>
        </div>

        <Link href={`/${locale}/quiz/blockchain-basics`}>
          <div className="bg-gradient-to-r from-[#7E57C2] to-[#5E35B1] rounded-xl p-5 text-white shadow-md relative overflow-hidden hover:shadow-lg transition-shadow cursor-pointer">
            <div className="absolute -right-4 top-1/2 -translate-y-1/2 opacity-20 text-8xl transform rotate-12 blur-[2px]">
              <Gift className="w-24 h-24" />
            </div>

            <div className="relative z-10">
              <h4 className="font-bold text-lg mb-1">{tCards('blockchainBasicsChallenge')}</h4>
              <p className="text-white/80 text-sm mb-5 pr-12">
                {tCards('blockchainBasicsChallengeDesc')}
              </p>

              <div className="flex items-center gap-3">
                <div className="flex-1">
                  <div className="text-[10px] font-semibold mb-1.5 text-white/90">0 / 10</div>
                  <div className="w-full h-2 bg-black/20 rounded-full overflow-hidden">
                    <div className="h-full bg-white rounded-full" style={{ width: '0%' }}></div>
                  </div>
                </div>
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm shrink-0 shadow-sm border border-white/20">
                  <span className="text-xl">🎁</span>
                </div>
              </div>
            </div>
          </div>
        </Link>
      </div>

      <BottomNav />
    </div>
  );
}
