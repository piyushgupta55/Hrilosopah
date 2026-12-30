import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, email, password, interests, goal, experience, dailyTime, attemptId } = body;
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!normalizedEmail || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return NextResponse.json({ error: 'Please enter a valid email address' }, { status: 400 });
    }

    if (typeof password !== 'string' || password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long' },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: 'insensitive' } },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'An account with this email already exists' },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        password: hashedPassword,
        name: name?.trim() || null,
        interests: JSON.stringify(interests || []),
        goal: goal || '',
        experience: experience || '',
        dailyTime: dailyTime || '',
      },
    });

    // Attach completed quiz attempt to the newly created user (if signing up after a quiz)
    if (typeof attemptId === 'string' && attemptId && !attemptId.startsWith('att_')) {
      try {
        await prisma.attempt.updateMany({
          where: { id: attemptId, userId: null },
          data: { userId: user.id, email: normalizedEmail },
        });
      } catch (linkErr) {
        console.warn('[Register] Could not link attemptId to user:', linkErr);
      }
    }

    return NextResponse.json({ success: true, userId: user.id }, { status: 201 });
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: 'Unable to create account right now. Please try again later.' },
      { status: 500 }
    );
  }
}
