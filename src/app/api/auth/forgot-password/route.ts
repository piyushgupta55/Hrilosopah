import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createResetToken } from '@/lib/resetToken';
import { getBaseUrl } from '@/lib/baseUrl';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const locale = typeof body?.locale === 'string' && body.locale ? body.locale : 'en';

    if (!email) {
      return NextResponse.json({ error: 'Please enter your email address.' }, { status: 400 });
    }

    if (!EMAIL_REGEX.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
      select: { id: true, email: true, password: true, name: true },
    });

    const origin = req.headers.get('origin') || getBaseUrl();

    if (user) {
      const token = createResetToken(user.id, user.email, user.password);
      const resetUrl = `${origin}/${locale}/reset-password?token=${encodeURIComponent(token)}`;

      const resendApiKey = process.env.RESEND_API_KEY;
      const fromAddress = process.env.EMAIL_FROM || 'Hrilosopah <info@hrilosopah.ai>';

      if (resendApiKey) {
        const mailRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromAddress,
            to: [user.email],
            subject: 'Reset your Hrilosopah password',
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; color: #111827;">
                <h2 style="margin-bottom: 12px;">Reset your password</h2>
                <p>Hi${user.name ? ` ${user.name}` : ''},</p>
                <p>We received a request to reset your Hrilosopah password. Click the button below to choose a new password. This link expires in 1 hour.</p>
                <p style="margin: 24px 0;">
                  <a href="${resetUrl}" style="background: #2563EB; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">Reset Password</a>
                </p>
                <p style="font-size: 13px; color: #6B7280;">If you did not request this, you can safely ignore this email.</p>
              </div>
            `,
          }),
        });

        if (!mailRes.ok) {
          const errText = await mailRes.text().catch(() => '');
          console.error('[FORGOT_PASSWORD] Resend email error:', mailRes.status, errText);
          return NextResponse.json(
            {
              error:
                'Unable to send reset email right now. Please try again later or contact info@hrilosopah.ai.',
            },
            { status: 500 }
          );
        }
      } else {
        console.warn(
          `[FORGOT_PASSWORD] RESEND_API_KEY not configured. Reset link generated for ${user.email}: ${resetUrl}`
        );
        return NextResponse.json(
          {
            success: true,
            emailConfigured: false,
            message:
              'Automated reset emails are not configured yet. Please contact info@hrilosopah.ai from your registered email and our team will help you reset your password.',
          },
          { status: 200 }
        );
      }
    }

    // Generic success response prevents email enumeration
    return NextResponse.json({
      success: true,
      emailConfigured: true,
      message:
        'If an account exists for that email address, we have sent a password reset link. Please check your inbox and spam folder.',
    });
  } catch (error) {
    console.error('[FORGOT_PASSWORD_ERROR]', error);
    return NextResponse.json(
      { error: 'Unable to process your request right now. Please try again later.' },
      { status: 500 }
    );
  }
}
