import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  const body = await req.text();
  const signature = req.headers.get('stripe-signature') || '';

  let event: any;

  try {
    if (process.env.STRIPE_WEBHOOK_SECRET) {
      event = stripe.webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET);
    } else {
      event = JSON.parse(body);
    }
  } catch (err: any) {
    console.error(`[STRIPE_WEBHOOK_ERROR] Signature verification failed:`, err?.message);
    return NextResponse.json({ error: 'Webhook signature verification failed' }, { status: 400 });
  }

  // Handle event
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object;
      const attemptId = session.metadata?.attemptId;
      console.log(`[STRIPE_PAYMENT_SUCCESS] Payment completed for session: ${session.id}`);

      try {
        if (attemptId && !attemptId.startsWith('att_')) {
          const existingAttempt = await prisma.attempt.findUnique({
            where: { id: attemptId },
            select: { id: true },
          });

          if (existingAttempt) {
            await prisma.attempt.update({
              where: { id: attemptId },
              data: {
                paymentStatus: 'paid',
                ...(session.customer_email ? { email: session.customer_email } : {}),
              },
            });

            await prisma.payment.upsert({
              where: { stripeSessionId: session.id },
              update: {
                status: 'paid',
                stripePaymentIntentId:
                  typeof session.payment_intent === 'string' ? session.payment_intent : null,
              },
              create: {
                attemptId,
                stripeSessionId: session.id,
                stripePaymentIntentId:
                  typeof session.payment_intent === 'string' ? session.payment_intent : null,
                amount: session.amount_total ?? 123,
                currency: session.currency ?? 'eur',
                status: 'paid',
              },
            });
          }
        }
      } catch (dbErr) {
        console.error('[STRIPE_WEBHOOK_DB_ERROR] Could not record payment in DB:', dbErr);
      }
      break;
    }
    default:
      console.log(`[STRIPE_WEBHOOK] Unhandled event type: ${event.type}`);
  }

  return NextResponse.json({ received: true });
}
