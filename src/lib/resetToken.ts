import crypto from 'crypto';

const DEFAULT_EXPIRY_MS = 60 * 60 * 1000; // 1 hour

function getSecret(): string {
  return (
    process.env.NEXTAUTH_SECRET ||
    process.env.AUTH_SECRET ||
    'hrilosopah-fallback-secret-production-key-2026'
  );
}

interface ResetPayload {
  userId: string;
  email: string;
  exp: number;
}

/**
 * Generates a signed, expiring, single-use reset token.
 * Binding the HMAC to the user's current password hash ensures the token
 * automatically invalidates once the password is changed.
 */
export function createResetToken(
  userId: string,
  email: string,
  currentPasswordHash: string,
  expiresInMs: number = DEFAULT_EXPIRY_MS
): string {
  const payload: ResetPayload = {
    userId,
    email,
    exp: Date.now() + expiresInMs,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', `${getSecret()}:${currentPasswordHash}`)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${sig}`;
}

export function decodeResetTokenPayload(token: string): ResetPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const raw = Buffer.from(parts[0], 'base64url').toString('utf8');
    const payload = JSON.parse(raw) as ResetPayload;
    if (
      !payload ||
      typeof payload.userId !== 'string' ||
      typeof payload.email !== 'string' ||
      typeof payload.exp !== 'number'
    ) {
      return null;
    }
    if (Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function verifyResetToken(token: string, currentPasswordHash: string): ResetPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encodedPayload, providedSig] = parts;

    const expectedSig = crypto
      .createHmac('sha256', `${getSecret()}:${currentPasswordHash}`)
      .update(encodedPayload)
      .digest('base64url');

    const providedBuf = Buffer.from(providedSig, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (providedBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

    return decodeResetTokenPayload(token);
  } catch {
    return null;
  }
}
