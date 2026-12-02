import { createRemoteJWKSet, jwtVerify } from 'jose';
import firebaseConfig from '@/firebase-applet-config.json';

const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
const FIREBASE_ISSUER = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;
const FIREBASE_JWKS = createRemoteJWKSet(
  new URL(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  )
);

export interface VerifiedFirebaseCaller {
  uid: string;
  email: string;
}

export async function verifyFirebaseBearerToken(
  authHeader: string | null
): Promise<VerifiedFirebaseCaller | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (token.length < 32 || token.length > 8192) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, FIREBASE_JWKS, {
      issuer: FIREBASE_ISSUER,
      audience: FIREBASE_PROJECT_ID,
      algorithms: ['RS256'],
    });

    const uid = typeof payload.sub === 'string' ? payload.sub.trim() : '';
    if (!uid || uid.length > 128) {
      return null;
    }

    if (payload.email_verified === false) {
      return null;
    }

    return {
      uid,
      email: typeof payload.email === 'string' ? payload.email : '',
    };
  } catch {
    return null;
  }
}

interface RateBucket {
  minuteCount: number;
  minuteResetAt: number;
  dayCount: number;
  dayResetAt: number;
}

const MINUTE_WINDOW_MS = 60_000;
const DAY_WINDOW_MS = 86_400_000;
const MAX_REQUESTS_PER_MINUTE = 20;
const MAX_REQUESTS_PER_DAY = 250;

const uidRateBuckets = new Map<string, RateBucket>();

export interface RateLimitDecision {
  allowed: boolean;
  remainingMinute: number;
  remainingDay: number;
  retryAfterSec: number;
}

export function checkUidRateLimit(uid: string): RateLimitDecision {
  const now = Date.now();

  if (uidRateBuckets.size > 2000) {
    for (const [key, b] of uidRateBuckets.entries()) {
      if (b.dayResetAt <= now) {
        uidRateBuckets.delete(key);
      }
    }
  }

  let bucket = uidRateBuckets.get(uid);
  if (!bucket) {
    bucket = {
      minuteCount: 0,
      minuteResetAt: now + MINUTE_WINDOW_MS,
      dayCount: 0,
      dayResetAt: now + DAY_WINDOW_MS,
    };
  }

  if (now >= bucket.minuteResetAt) {
    bucket.minuteCount = 0;
    bucket.minuteResetAt = now + MINUTE_WINDOW_MS;
  }
  if (now >= bucket.dayResetAt) {
    bucket.dayCount = 0;
    bucket.dayResetAt = now + DAY_WINDOW_MS;
  }

  if (bucket.minuteCount >= MAX_REQUESTS_PER_MINUTE) {
    uidRateBuckets.set(uid, bucket);
    return {
      allowed: false,
      remainingMinute: 0,
      remainingDay: Math.max(0, MAX_REQUESTS_PER_DAY - bucket.dayCount),
      retryAfterSec: Math.max(1, Math.ceil((bucket.minuteResetAt - now) / 1000)),
    };
  }

  if (bucket.dayCount >= MAX_REQUESTS_PER_DAY) {
    uidRateBuckets.set(uid, bucket);
    return {
      allowed: false,
      remainingMinute: 0,
      remainingDay: 0,
      retryAfterSec: Math.max(1, Math.ceil((bucket.dayResetAt - now) / 1000)),
    };
  }

  bucket.minuteCount += 1;
  bucket.dayCount += 1;
  uidRateBuckets.set(uid, bucket);

  return {
    allowed: true,
    remainingMinute: Math.max(0, MAX_REQUESTS_PER_MINUTE - bucket.minuteCount),
    remainingDay: Math.max(0, MAX_REQUESTS_PER_DAY - bucket.dayCount),
    retryAfterSec: 0,
  };
}

const MAX_TTS_PER_MINUTE = 60;
const MAX_TTS_PER_DAY = 1200;
const ttsRateBuckets = new Map<string, RateBucket>();

export function checkTtsRateLimit(uid: string): RateLimitDecision {
  const now = Date.now();

  if (ttsRateBuckets.size > 2000) {
    for (const [key, b] of ttsRateBuckets.entries()) {
      if (b.dayResetAt <= now) {
        ttsRateBuckets.delete(key);
      }
    }
  }

  let bucket = ttsRateBuckets.get(uid);
  if (!bucket) {
    bucket = {
      minuteCount: 0,
      minuteResetAt: now + MINUTE_WINDOW_MS,
      dayCount: 0,
      dayResetAt: now + DAY_WINDOW_MS,
    };
  }

  if (now >= bucket.minuteResetAt) {
    bucket.minuteCount = 0;
    bucket.minuteResetAt = now + MINUTE_WINDOW_MS;
  }
  if (now >= bucket.dayResetAt) {
    bucket.dayCount = 0;
    bucket.dayResetAt = now + DAY_WINDOW_MS;
  }

  if (bucket.minuteCount >= MAX_TTS_PER_MINUTE) {
    ttsRateBuckets.set(uid, bucket);
    return {
      allowed: false,
      remainingMinute: 0,
      remainingDay: Math.max(0, MAX_TTS_PER_DAY - bucket.dayCount),
      retryAfterSec: Math.max(1, Math.ceil((bucket.minuteResetAt - now) / 1000)),
    };
  }

  if (bucket.dayCount >= MAX_TTS_PER_DAY) {
    ttsRateBuckets.set(uid, bucket);
    return {
      allowed: false,
      remainingMinute: 0,
      remainingDay: 0,
      retryAfterSec: Math.max(1, Math.ceil((bucket.dayResetAt - now) / 1000)),
    };
  }

  bucket.minuteCount += 1;
  bucket.dayCount += 1;
  ttsRateBuckets.set(uid, bucket);

  return {
    allowed: true,
    remainingMinute: Math.max(0, MAX_TTS_PER_MINUTE - bucket.minuteCount),
    remainingDay: Math.max(0, MAX_TTS_PER_DAY - bucket.dayCount),
    retryAfterSec: 0,
  };
}

