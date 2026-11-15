/**
 * POST /api/contact — Vercel Function behind the enquiry form.
 *
 * Sends the enquiry to CONTACT_TO (Henk@thefm.co.za) through Resend's HTTPS API. No SDK, no dependencies.
 *
 * Spam protection, in order:
 *   1. same-origin check   — the Origin header must match the host the form was served from
 *   2. honeypot            — the hidden "company_website" field must be empty
 *   3. fill time           — a person needs more than 3 seconds to fill in the form
 *   4. field validation    — lengths, a plausible email and phone, no links stuffed into the name
 *   5. Cloudflare Turnstile — only when TURNSTILE_SECRET_KEY is set
 * Bots that trip 2 or 3 get a normal "ok" response, so they learn nothing.
 *
 * Environment variables (Vercel → Project → Settings → Environment Variables):
 *   RESEND_API_KEY        required
 *   CONTACT_FROM          required, e.g. "The Financial Manager website <website@thefinancialmanager.co.za>"
 *   CONTACT_TO            optional, defaults to Henk@thefm.co.za
 *   TURNSTILE_SECRET_KEY  optional
 */

const DEFAULT_TO = 'Henk@thefm.co.za';
const MIN_FILL_MS = 3_000;
const MAX_FILL_MS = 24 * 60 * 60 * 1000;

type Fields = Record<string, string>;

const clean = (v: unknown, max: number) =>
  String(v ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .trim()
    .slice(0, max);

const oneLine = (v: unknown, max: number) => clean(v, max).replace(/[\r\n]+/g, ' ');

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function validate(raw: Fields): { ok: true; data: Fields } | { ok: false; error: string } {
  const data = {
    name: oneLine(raw.name, 120),
    phone: oneLine(raw.phone, 30),
    email: oneLine(raw.email, 160).toLowerCase(),
    service: oneLine(raw.service, 80) || 'Not specified',
    message: clean(raw.message, 2000),
    page: oneLine(raw.page, 200),
  };
  if (data.name.length < 2) return { ok: false, error: 'name' };
  if (/https?:\/\/|www\./i.test(data.name)) return { ok: false, error: 'name' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) return { ok: false, error: 'email' };
  if ((data.phone.match(/\d/g) ?? []).length < 9 || !/^[\d\s()+\-.]+$/.test(data.phone)) return { ok: false, error: 'phone' };
  return { ok: true, data };
}

async function readFields(request: Request): Promise<Fields> {
  const type = request.headers.get('content-type') ?? '';
  if (type.includes('application/json')) {
    const body = await request.json();
    return Object.fromEntries(Object.entries(body ?? {}).map(([k, v]) => [k, String(v ?? '')]));
  }
  const form = await request.formData();
  const out: Fields = {};
  form.forEach((value, key) => {
    if (typeof value === 'string') out[key] = value;
  });
  return out;
}

async function turnstileOk(token: string, ip: string | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true; // Turnstile is not switched on.
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
  const json = (await res.json().catch(() => ({}))) as { success?: boolean };
  return json.success === true;
}

async function sendEmail(d: Fields): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.CONTACT_FROM;
  const to = process.env.CONTACT_TO || DEFAULT_TO;
  if (!key || !from) throw new Error('Email is not configured: set RESEND_API_KEY and CONTACT_FROM.');

  const rows: [string, string][] = [
    ['Name', d.name],
    ['Phone', d.phone],
    ['Email', d.email],
    ['Service', d.service],
    ['Message', d.message || '(none)'],
    ['Sent from', d.page || '(unknown page)'],
  ];
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n');
  const html =
    `<h2 style="font-family:sans-serif">New website enquiry</h2><table style="font-family:sans-serif;border-collapse:collapse">` +
    rows
      .map(
        ([k, v]) =>
          `<tr><td style="padding:6px 16px 6px 0;color:#4b5a69;vertical-align:top"><strong>${k}</strong></td><td style="padding:6px 0;white-space:pre-wrap">${escapeHtml(v)}</td></tr>`,
      )
      .join('') +
    `</table><p style="font-family:sans-serif;color:#4b5a69">Reply to this email to answer ${escapeHtml(d.name)} directly.</p>`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: d.email,
      subject: `Website enquiry: ${d.service} (${d.name})`,
      text,
      html,
    }),
  });
  if (!res.ok) throw new Error(`Resend responded ${res.status}: ${(await res.text()).slice(0, 300)}`);
}

export async function handle(request: Request): Promise<Response> {
  const wantsJson = (request.headers.get('accept') ?? '').includes('application/json');
  const url = new URL(request.url);
  const reply = (status: number, body: { ok: boolean; error?: string }) =>
    wantsJson
      ? new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })
      : // Plain form post (JavaScript off): send the browser to a page instead of showing JSON.
        new Response(null, { status: 303, headers: { Location: body.ok ? '/thank-you' : '/contact?sent=0#enquiry', 'Cache-Control': 'no-store' } });

  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ ok: false, error: 'method' }), { status: 405, headers: { Allow: 'POST', 'Content-Type': 'application/json' } });
  }

  // 1. Same-origin only. Browsers always send Origin on a cross-site POST.
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? url.host;
  if (origin) {
    let originHost = '';
    try {
      originHost = new URL(origin).host;
    } catch {
      /* malformed Origin: treated as a mismatch below */
    }
    if (originHost !== host) return reply(403, { ok: false, error: 'origin' });
  }

  let raw: Fields;
  try {
    raw = await readFields(request);
  } catch {
    return reply(400, { ok: false, error: 'bad-request' });
  }

  // 2 + 3. Honeypot and fill time. Pretend it worked so a bot has nothing to adapt to.
  const elapsed = Date.now() - Number(raw.started || 0);
  if (clean(raw.company_website, 200) !== '' || (raw.started && (elapsed < MIN_FILL_MS || elapsed > MAX_FILL_MS))) {
    return reply(200, { ok: true });
  }

  // 4. Validation.
  const result = validate(raw);
  if (!result.ok) return reply(422, { ok: false, error: result.error });

  // 5. Turnstile (optional).
  const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || null;
  try {
    if (!(await turnstileOk(clean(raw['cf-turnstile-response'], 4096), ip))) return reply(403, { ok: false, error: 'captcha' });
  } catch {
    return reply(502, { ok: false, error: 'captcha' });
  }

  try {
    await sendEmail(result.data);
  } catch (err) {
    console.error('[contact] send failed:', err instanceof Error ? err.message : err);
    return reply(502, { ok: false, error: 'send-failed' });
  }
  return reply(200, { ok: true });
}

export default { fetch: handle };
