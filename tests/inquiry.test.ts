import test from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeHtml,
  handleInquiryRequest,
  validateInquiryPayload,
  type InquiryEnv,
} from '../functions/api/inquiry.ts';

const VALID_ENV: InquiryEnv = {
  TURNSTILE_SECRET_KEY: 'secret-turnstile-test-key',
  RESEND_API_KEY: 're_test_secret_key_12345',
  INQUIRY_FROM_EMAIL: 'noreply@handsomefashion.example.com',
  INQUIRY_TO_EMAIL: 'sales@handsomefashion.example.com',
};

function makePostRequest(body: unknown): Request {
  return new Request('https://handsomefashion.example.com/api/inquiry', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'CF-Connecting-IP': '203.0.113.10',
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

test('rejects missing required fields and invalid email with 400', async () => {
  const resMissing = await handleInquiryRequest(
    makePostRequest({ type: 'contact', name: '', email: 'alex@label.com', message: 'Hi' }),
    VALID_ENV,
  );
  assert.equal(resMissing.status, 400);

  const resBadEmail = await handleInquiryRequest(
    makePostRequest({ type: 'contact', name: 'Alex', email: 'not-an-email', message: 'Hi' }),
    VALID_ENV,
  );
  assert.equal(resBadEmail.status, 400);
});

test('requires orderNumber for tracking mode and items for wishlist mode', async () => {
  const resTracking = await handleInquiryRequest(
    makePostRequest({
      type: 'tracking',
      name: 'Alex',
      email: 'alex@label.com',
      turnstileToken: 'tok-1',
    }),
    VALID_ENV,
  );
  assert.equal(resTracking.status, 400);

  const resWishlist = await handleInquiryRequest(
    makePostRequest({
      type: 'wishlist',
      name: 'Alex',
      email: 'alex@label.com',
      message: 'Need quote',
      items: [],
      turnstileToken: 'tok-1',
    }),
    VALID_ENV,
  );
  assert.equal(resWishlist.status, 400);
});

test('silently succeeds without external calls when honeypot website is filled', async () => {
  let fetchCalled = false;
  const mockFetch: typeof fetch = async () => {
    fetchCalled = true;
    throw new Error('Should not be called');
  };

  const res = await handleInquiryRequest(
    makePostRequest({
      type: 'contact',
      name: 'Bot',
      email: 'bot@spam.example.com',
      message: 'Spam message',
      website: 'https://spam-site.example.com',
    }),
    VALID_ENV,
    mockFetch,
  );

  assert.equal(res.status, 200);
  const json = (await res.json()) as { ok: boolean };
  assert.equal(json.ok, true);
  assert.equal(fetchCalled, false);
});

test('returns 500 when required server environment variables are missing', async () => {
  const res = await handleInquiryRequest(
    makePostRequest({
      type: 'contact',
      name: 'Alex',
      email: 'alex@label.com',
      message: 'Need 100 hoodies',
      turnstileToken: 'tok-1',
    }),
    {},
  );
  assert.equal(res.status, 500);
  const json = (await res.json()) as { ok: boolean; error: string };
  assert.equal(json.ok, false);
  assert.doesNotMatch(json.error, /RESEND_API_KEY|TURNSTILE_SECRET_KEY/);
});

test('returns 403 and skips Resend when Turnstile verification fails', async () => {
  const calls: string[] = [];
  const mockFetch: typeof fetch = async (input) => {
    calls.push(String(input));
    return new Response(JSON.stringify({ success: false }), { status: 200 });
  };

  const res = await handleInquiryRequest(
    makePostRequest({
      type: 'contact',
      name: 'Alex',
      email: 'alex@label.com',
      message: 'Quote please',
      turnstileToken: 'bad-token',
    }),
    VALID_ENV,
    mockFetch,
  );

  assert.equal(res.status, 403);
  assert.equal(calls.length, 1);
  assert.match(calls[0], /turnstile\/v0\/siteverify/);
});

test('verifies Turnstile, escapes HTML, and delivers wishlist email via Resend', async () => {
  let resendHeaders: HeadersInit | undefined;
  let resendBody: Record<string, unknown> | undefined;

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    if (url.includes('turnstile')) {
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }
    if (url.includes('api.resend.com/emails')) {
      resendHeaders = init?.headers;
      resendBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return new Response(JSON.stringify({ id: 'email_123' }), { status: 200 });
    }
    throw new Error(`Unexpected URL: ${url}`);
  };

  const res = await handleInquiryRequest(
    makePostRequest({
      type: 'wishlist',
      name: 'Alex <script>alert(1)</script>',
      email: 'alex@label.com',
      company: 'Studio & Co',
      message: 'Need <b>custom</b> wash',
      turnstileToken: 'valid-token',
      items: [
        {
          sku: 'HF-MN-201',
          title: 'Heavyweight Acid Wash Hoodie 520GSM',
          category: 'mens',
          quantity: 150,
        },
      ],
    }),
    VALID_ENV,
    mockFetch,
  );

  assert.equal(res.status, 200);
  const json = (await res.json()) as { ok: boolean };
  assert.equal(json.ok, true);

  assert.ok(resendHeaders);
  assert.equal((resendHeaders as Record<string, string>).Authorization, `Bearer ${VALID_ENV.RESEND_API_KEY}`);
  assert.ok(resendBody);
  assert.equal(resendBody.reply_to, 'alex@label.com');
  assert.equal(resendBody.from, VALID_ENV.INQUIRY_FROM_EMAIL);
  assert.deepEqual(resendBody.to, [VALID_ENV.INQUIRY_TO_EMAIL]);

  const html = String(resendBody.html);
  assert.ok(!html.includes('<script>'));
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(html, /HF-MN-201/);
  assert.match(html, /150/);
});

test('returns 502 without leaking secrets when Resend fails', async () => {
  const mockFetch: typeof fetch = async (input) => {
    if (String(input).includes('turnstile')) {
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }
    return new Response(JSON.stringify({ message: 'Upstream error' }), { status: 500 });
  };

  const res = await handleInquiryRequest(
    makePostRequest({
      type: 'contact',
      name: 'Alex',
      email: 'alex@label.com',
      message: 'Please send swatches',
      turnstileToken: 'valid-token',
    }),
    VALID_ENV,
    mockFetch,
  );

  assert.equal(res.status, 502);
  const json = (await res.json()) as { ok: boolean; error: string };
  assert.equal(json.ok, false);
  assert.doesNotMatch(json.error, /re_test_secret_key_12345/);
});

test('escapeHtml & validateInquiryPayload helpers handle edge cases cleanly', () => {
  assert.equal(escapeHtml(`<a href="x">'&`), `&lt;a href=&quot;x&quot;&gt;&#39;&amp;`);
  const invalid = validateInquiryPayload(['not', 'an', 'object']);
  assert.equal(invalid.ok, false);
});
