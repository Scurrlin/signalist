import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { test } from 'node:test';
import { betterAuth } from 'better-auth';
import { createAuthMiddleware } from 'better-auth/api';

async function loadLimiter(t, onRender) {
  t.mock.property(process, 'env', { ...process.env, RENDER: String(onRender) });
  return import(`../lib/rate-limit.ts?render=${onRender}`);
}

const visitor = (ip, forwarded = '192.0.2.1') => new Headers({
  'cf-connecting-ip': ip,
  'x-forwarded-for': forwarded,
  'x-real-ip': forwarded,
  'content-type': 'application/json',
});

test('only the Render ingress supplies a visitor IP, with one fallback for invalid or absent addresses', async t => {
  const { getClientIp } = await loadLimiter(t, true);
  assert.equal(getClientIp(visitor('203.0.113.8', '192.0.2.2, 192.0.2.3')), '203.0.113.8');
  assert.equal(getClientIp(visitor('::ffff:203.0.113.8')), '203.0.113.8');
  assert.equal(getClientIp(visitor('2001:db8::1')), getClientIp(visitor('2001:db8::2')));

  const fallback = getClientIp(new Headers());
  assert.equal(getClientIp(new Headers({ 'x-forwarded-for': '192.0.2.4' })), fallback);
  assert.equal(getClientIp(visitor('invalid')), fallback);
  assert.equal(getClientIp(visitor('203.0.113.1, 203.0.113.2')), fallback);
});

test('outside Render, even a well-formed Cloudflare header is untrusted', async t => {
  const { getClientIp } = await loadLimiter(t, false);
  assert.equal(getClientIp(visitor('203.0.113.9')), getClientIp(new Headers()));
});

const baseURL = 'http://localhost';
const body = { name: 'Test', email: 'test@example.org', password: 'unused-in-test' };

function createTestAuth(options) {
  return betterAuth({
    ...options,
    rateLimit: { ...options.rateLimit, enabled: true },
    baseURL,
    secret: randomBytes(32).toString('hex'),
    emailAndPassword: { enabled: true },
    // Exercise Better Auth's dispatch and stop after our hook, before database access.
    plugins: [{
      id: 'stub-auth',
      hooks: { before: [{
        matcher: () => true,
        handler: createAuthMiddleware(async ctx => ctx.json({ ok: true })),
      }] },
    }],
  });
}

test('the form and HTTP route share five sign-ins despite changing forwarded headers', async t => {
  const { authRateLimitOptions } = await loadLimiter(t, true);
  const form = createTestAuth(authRateLimitOptions);
  // The route can have its own copy of the server module.
  const route = createTestAuth((await import('../lib/rate-limit.ts?route')).authRateLimitOptions);
  const headers = visitor('203.0.113.10');
  const post = () => route.handler(new Request(`${baseURL}/api/auth/sign-in/email`, {
    method: 'POST', headers, body: JSON.stringify(body),
  }));

  for (let i = 1; i <= 4; i++) {
    await form.api.signInEmail({ body, headers: visitor('203.0.113.10', `192.0.2.${i}`) });
  }
  assert.equal((await post()).status, 200);
  assert.equal((await post()).status, 429);
  await assert.rejects(form.api.signInEmail({ body, headers }), { statusCode: 429 });
  await form.api.signInEmail({ body, headers: visitor('203.0.113.11') });
});

test('sign-in and sign-up have independent limits and reopen at their respective deadlines', async t => {
  const { authRateLimitOptions } = await loadLimiter(t, true);
  const auth = createTestAuth(authRateLimitOptions);
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  const headers = visitor('203.0.113.12');
  const signIn = () => auth.api.signInEmail({ body, headers });
  const signUp = () => auth.api.signUpEmail({ body, headers });

  for (let i = 0; i < 5; i++) await signIn();
  for (let i = 0; i < 3; i++) await signUp();
  now += 59_999;
  await assert.rejects(signIn(), { statusCode: 429 });
  await assert.rejects(signUp(), { statusCode: 429 });
  now += 1;
  await signIn();
  now += 239_999;
  await assert.rejects(signUp(), { statusCode: 429 });
  now += 1;
  await signUp();
});
