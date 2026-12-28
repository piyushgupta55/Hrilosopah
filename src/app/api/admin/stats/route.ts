import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const dayRanges = Array.from({ length: 7 }, (_, idx) => {
      const i = 6 - idx;
      const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i + 1);
      return {
        dayStart,
        dayEnd,
        dateLabel: dayStart.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'numeric',
          day: 'numeric',
        }),
      };
    });

    const [
      totalUsers,
      newSignups7Days,
      dauAttempts,
      mauAttempts,
      completedToday,
      completedThisWeek,
      streakAgg,
      publishedQuizzes,
      draftQuizzes,
      topQuizAttempts,
      languageGroups,
      ...dayCounts
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
      prisma.attempt.groupBy({
        by: ['sessionId'],
        where: { startedAt: { gte: startOfToday } },
      }),
      prisma.attempt.groupBy({
        by: ['sessionId'],
        where: { startedAt: { gte: thirtyDaysAgo } },
      }),
      prisma.attempt.count({ where: { completedAt: { gte: startOfToday } } }),
      prisma.attempt.count({ where: { completedAt: { gte: sevenDaysAgo } } }),
      prisma.user.aggregate({
        _avg: { currentStreak: true },
        where: { status: 'Active' },
      }),
      prisma.quiz.count({ where: { isActive: true } }),
      prisma.quiz.count({ where: { isActive: false } }),
      prisma.attempt.groupBy({
        by: ['quizId'],
        _count: { id: true },
        where: { completedAt: { not: null } },
        orderBy: { _count: { id: 'desc' } },
        take: 5,
      }),
      prisma.user.groupBy({
        by: ['language'],
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
      }),
      ...dayRanges.map(({ dayStart, dayEnd }) =>
        prisma.attempt.count({
          where: { completedAt: { gte: dayStart, lt: dayEnd } },
        })
      ),
    ]);

    const dau = dauAttempts.length;
    const mau = mauAttempts.length;
    const avgStreak = streakAgg._avg.currentStreak
      ? Math.round(streakAgg._avg.currentStreak * 10) / 10
      : 0;

    const quizIds = topQuizAttempts.map((q) => q.quizId);
    const quizzesInfo =
      quizIds.length > 0
        ? await prisma.quiz.findMany({
            where: { id: { in: quizIds } },
            select: {
              id: true,
              slug: true,
              translations: {
                where: { locale: 'en' },
                take: 1,
                select: { title: true },
              },
            },
          })
        : [];

    const topQuizzes = topQuizAttempts.map((item) => {
      const q = quizzesInfo.find((quiz) => quiz.id === item.quizId);
      return {
        quizId: item.quizId,
        title: q?.translations[0]?.title || q?.slug.toUpperCase().replace(/-/g, ' ') || 'Quiz',
        slug: q?.slug || '',
        completionsCount: item._count.id,
      };
    });

    const languageBreakdown = languageGroups.map((g) => ({
      language: g.language || 'English',
      userCount: g._count.id,
    }));

    const completionsPerDay = dayRanges.map(({ dateLabel }, idx) => ({
      dateLabel,
      count: dayCounts[idx],
    }));

    return NextResponse.json({
      success: true,
      stats: {
        totalUsers,
        newSignups7Days,
        dau,
        mau,
        completedToday,
        completedThisWeek,
        avgStreak,
        publishedQuizzes,
        draftQuizzes,
        topQuizzes,
        languageBreakdown,
        completionsPerDay,
      },
    });
  } catch (error: any) {
    console.error('Error computing admin stats:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to compute admin stats.' },
      { status: 500 }
    );
  }
}
