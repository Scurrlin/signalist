import { APIError, createAuthMiddleware, getIP } from 'better-auth/api';

type Bucket = { count: number; resetAt: number };

// Next.js can bundle the form actions and the auth route separately in one process.
const server = globalThis as typeof globalThis & { signalistRateLimits?: Map<string, Bucket> };
const buckets = server.signalistRateLimits ??= new Map<string, Bucket>();
let callsSinceCleanup = 0;
const CLEANUP_EVERY_CALLS = 100;

const sweepExpired = (now: number) => {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
};

export const checkRateLimit = (key: string, max: number, windowMs: number): boolean => {
  const now = Date.now();

  callsSinceCleanup += 1;
  if (callsSinceCleanup >= CLEANUP_EVERY_CALLS) {
    callsSinceCleanup = 0;
    sweepExpired(now);
  }

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (bucket.count >= max) return false;

  bucket.count += 1;
  return true;
};

// Only Render's public Cloudflare ingress supplies a trusted visitor address.
// Without it, share a fallback bucket instead of accepting caller-supplied IPs.
const ipAddress = {
  ipAddressHeaders: process.env.RENDER === 'true' ? ['cf-connecting-ip'] : [],
};

export const getClientIp = (headers: Headers): string =>
  getIP(headers, { advanced: { ipAddress } }) ?? 'unknown';

const emailLimits = {
  '/sign-in/email': { window: 60, max: 5 },
  '/sign-up/email': { window: 300, max: 3 },
};

export const authRateLimitOptions = {
  advanced: { ipAddress },
  rateLimit: {
    window: 60,
    max: 100,
    customRules: emailLimits,
  },
  hooks: {
    // Better Auth's built-in HTTP limiter doesn't run for server-side auth.api calls.
    // This check counts form and HTTP attempts together before either checks a password.
    before: createAuthMiddleware(async ({ path, headers }) => {
      if (path !== '/sign-in/email' && path !== '/sign-up/email') return;

      const { window, max } = emailLimits[path];
      const ip = getClientIp(headers ?? new Headers());
      if (!checkRateLimit(`${path}:${ip}`, max, window * 1000)) {
        throw new APIError('TOO_MANY_REQUESTS', {
          message: path === '/sign-in/email'
            ? 'Too many sign-in attempts. Please wait a minute and try again'
            : 'Too many sign-up attempts. Please wait a few minutes and try again',
        });
      }
    }),
  },
};
