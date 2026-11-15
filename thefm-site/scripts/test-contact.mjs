#!/usr/bin/env node
/**
 * Tests the enquiry-form function (api/contact.ts) without sending any email:
 * the calls to Resend and Turnstile are intercepted.
 *   npm run test:contact
 * Needs Node 22.18+ (it imports the TypeScript file directly).
 */
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const { handle } = await import(fileURLToPath(new URL('../api/contact.ts', import.meta.url)));

const realFetch = globalThis.fetch;
let sent = [];
let turnstileSuccess = true;
globalThis.fetch = async (url, init) => {
  const u = String(url);
  if (u.includes('api.resend.com')) {
    sent.push({ auth: init.headers.Authorization, body: JSON.parse(init.body) });
    return new Response(JSON.stringify({ id: 'test' }), { status: 200 });
  }
  if (u.includes('turnstile')) return new Response(JSON.stringify({ success: turnstileSuccess }), { status: 200 });
  throw new Error('Unexpected outbound request: ' + u);
};

const ORIGIN = 'https://thefinancialmanager.co.za';
const good = () => ({
  name: 'Thabo Nkosi',
  phone: '082 555 0199',
  email: 'Thabo@Example.org',
  service: 'Payroll & PAYE',
  message: 'Hello <b>there</b>\nSecond line',
  page: '/services/payroll',
  company_website: '',
  started: String(Date.now() - 20_000),
});
const post = (fields, { json = true, origin = ORIGIN, method = 'POST' } = {}) =>
  handle(
    new Request(`${ORIGIN}/api/contact`, {
      method,
      headers: { ...(json ? { Accept: 'application/json' } : {}), ...(origin ? { Origin: origin } : {}), host: 'thefinancialmanager.co.za' },
      body: method === 'POST' ? new URLSearchParams(fields) : undefined,
    }),
  );
const env = (vars) => {
  for (const k of ['RESEND_API_KEY', 'CONTACT_FROM', 'CONTACT_TO', 'TURNSTILE_SECRET_KEY']) delete process.env[k];
  Object.assign(process.env, vars);
};
const configured = { RESEND_API_KEY: 'key_test', CONTACT_FROM: 'Website <website@thefinancialmanager.co.za>' };

let passed = 0;
const test = async (name, fn) => {
  sent = [];
  turnstileSuccess = true;
  try {
    await fn();
    passed++;
    console.log('  ✓ ' + name);
  } catch (e) {
    console.error('  ✗ ' + name + '\n    ' + e.message);
    process.exitCode = 1;
  }
};

console.log('api/contact.ts');

await test('rejects anything but POST', async () => {
  env(configured);
  const res = await post({}, { method: 'GET' });
  assert.equal(res.status, 405);
  assert.equal(res.headers.get('allow'), 'POST');
});

await test('sends a valid enquiry to Henk, with reply-to set to the visitor', async () => {
  env(configured);
  const res = await post(good());
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(sent.length, 1);
  const { auth, body } = sent[0];
  assert.equal(auth, 'Bearer key_test');
  assert.deepEqual(body.to, ['Henk@thefm.co.za']);
  assert.equal(body.reply_to, 'thabo@example.org');
  assert.equal(body.from, configured.CONTACT_FROM);
  assert.match(body.subject, /Payroll & PAYE/);
  assert.match(body.text, /Phone: 082 555 0199/);
  assert.match(body.text, /Sent from: \/services\/payroll/);
});

await test('escapes HTML in the message', async () => {
  env(configured);
  await post(good());
  assert.ok(sent[0].body.html.includes('Hello &lt;b&gt;there&lt;/b&gt;'));
  assert.ok(!sent[0].body.html.includes('<b>there</b>'));
});

await test('CONTACT_TO overrides the recipient', async () => {
  env({ ...configured, CONTACT_TO: 'test@example.org' });
  await post(good());
  assert.deepEqual(sent[0].body.to, ['test@example.org']);
});

await test('honeypot: pretends success, sends nothing', async () => {
  env(configured);
  const res = await post({ ...good(), company_website: 'http://spam.example' });
  assert.equal(res.status, 200);
  assert.equal(sent.length, 0);
});

await test('filled in under 3 seconds: pretends success, sends nothing', async () => {
  env(configured);
  const res = await post({ ...good(), started: String(Date.now() - 500) });
  assert.equal(res.status, 200);
  assert.equal(sent.length, 0);
});

await test('rejects a cross-site post', async () => {
  env(configured);
  const res = await post(good(), { origin: 'https://evil.example' });
  assert.equal(res.status, 403);
  assert.equal(sent.length, 0);
});

for (const [field, value] of [['email', 'not-an-email'], ['phone', '12345'], ['phone', 'call me maybe'], ['name', ''], ['name', 'Buy now http://spam.example']]) {
  await test(`rejects ${field} = "${value}"`, async () => {
    env(configured);
    const res = await post({ ...good(), [field]: value });
    assert.equal(res.status, 422);
    assert.equal((await res.json()).error, field);
    assert.equal(sent.length, 0);
  });
}

await test('accepts +27 numbers and long messages are cut at 2000 characters', async () => {
  env(configured);
  const res = await post({ ...good(), phone: '+27 (0)71 133-9659', message: 'x'.repeat(5000) });
  assert.equal(res.status, 200);
  assert.ok(sent[0].body.text.length < 2300);
});

await test('strips line breaks from the subject (no header injection)', async () => {
  env(configured);
  await post({ ...good(), name: 'Thabo\r\nBcc: someone@example.org' });
  assert.ok(!/[\r\n]/.test(sent[0].body.subject));
});

await test('reports a failure when email is not configured', async () => {
  env({});
  const res = await post(good());
  assert.equal(res.status, 502);
  assert.equal((await res.json()).error, 'send-failed');
});

await test('without JavaScript: redirects to /thank-you on success', async () => {
  env(configured);
  const res = await post(good(), { json: false });
  assert.equal(res.status, 303);
  assert.equal(res.headers.get('location'), '/thank-you');
  assert.equal(sent.length, 1);
});

await test('without JavaScript: redirects back to the form on an error', async () => {
  env(configured);
  const res = await post({ ...good(), email: 'nope' }, { json: false });
  assert.equal(res.status, 303);
  assert.equal(res.headers.get('location'), '/contact?sent=0#enquiry');
});

await test('Turnstile on: a missing token is rejected', async () => {
  env({ ...configured, TURNSTILE_SECRET_KEY: 'secret' });
  const res = await post(good());
  assert.equal(res.status, 403);
  assert.equal(sent.length, 0);
});

await test('Turnstile on: a failed check is rejected, a passed one sends', async () => {
  env({ ...configured, TURNSTILE_SECRET_KEY: 'secret' });
  turnstileSuccess = false;
  assert.equal((await post({ ...good(), 'cf-turnstile-response': 'tok' })).status, 403);
  turnstileSuccess = true;
  assert.equal((await post({ ...good(), 'cf-turnstile-response': 'tok' })).status, 200);
  assert.equal(sent.length, 1);
});

globalThis.fetch = realFetch;
console.log(`\n${passed} passed${process.exitCode ? ', some failed' : ''}`);
