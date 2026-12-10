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

// 联系页问卷的必填项（身份、设计需求、数量、询盘目的、电话）
const CONTACT_REQUIRED = {
  buyerType: 'Brand Owner',
  designNeed: 'Just Add My Logo',
  quantity: '100-199 Pieces',
  purpose: 'Switching Supplier',
  whatsapp: '+1 555 010 2030',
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
      ...CONTACT_REQUIRED,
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
      ...CONTACT_REQUIRED,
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
      ...CONTACT_REQUIRED,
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

function makeSuccessFetch(onResend: (body: Record<string, unknown>) => void): typeof fetch {
  return async (input, init) => {
    const url = String(input);
    if (url.includes('turnstile')) {
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }
    if (url.includes('api.resend.com/emails')) {
      onResend(JSON.parse(String(init?.body)) as Record<string, unknown>);
      return new Response(JSON.stringify({ id: 'email_456' }), { status: 200 });
    }
    throw new Error(`Unexpected URL: ${url}`);
  };
}

// "%PDF-1.4\n" 的 base64，足以通过文件头检查
const TINY_PDF_BASE64 = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n').toString('base64');

const SURVEY_BASE = {
  type: 'contact',
  name: 'Alex',
  email: 'alex@label.com',
  turnstileToken: 'valid-token',
  ...CONTACT_REQUIRED,
};

test('contact survey needs the required answers but not a free-text message', async () => {
  for (const missing of ['buyerType', 'designNeed', 'quantity', 'purpose', 'whatsapp']) {
    const body: Record<string, unknown> = { ...SURVEY_BASE };
    delete body[missing];
    const res = await handleInquiryRequest(makePostRequest(body), VALID_ENV);
    assert.equal(res.status, 400, `missing ${missing} should be rejected`);
  }

  const badTier = await handleInquiryRequest(
    makePostRequest({ ...SURVEY_BASE, quantity: 'a lot' }),
    VALID_ENV,
  );
  assert.equal(badTier.status, 400);

  let sent: Record<string, unknown> | undefined;
  const ok = await handleInquiryRequest(
    makePostRequest({ ...SURVEY_BASE, quantity: '200-499 Pieces' }),
    VALID_ENV,
    makeSuccessFetch((body) => {
      sent = body;
    }),
  );
  assert.equal(ok.status, 200);
  assert.equal(sent?.attachments, undefined);
});

test('product and wishlist inquiries still require a message', async () => {
  const res = await handleInquiryRequest(
    makePostRequest({
      type: 'product',
      name: 'Alex',
      email: 'alex@label.com',
      productSku: 'HF-MN-201',
      turnstileToken: 'valid-token',
    }),
    VALID_ENV,
  );
  assert.equal(res.status, 400);
});

test('survey answers are validated against the shared option lists and reach the email', async () => {
  const badOption = await handleInquiryRequest(
    makePostRequest({ ...SURVEY_BASE, buyerType: 'Pirate' }),
    VALID_ENV,
  );
  assert.equal(badOption.status, 400);

  const notString = await handleInquiryRequest(
    makePostRequest({ ...SURVEY_BASE, garment: ['Jackets'] }),
    VALID_ENV,
  );
  assert.equal(notString.status, 400);

  let sent: Record<string, unknown> | undefined;
  const res = await handleInquiryRequest(
    makePostRequest({
      ...SURVEY_BASE,
      quantity: '500-999 Pieces',
      buyerType: 'Vintage Streetwear',
      garment: 'Hoodies & Sweatshirts',
      budget: 'US$6,000-10,000',
      delivery: 'Urgent (within 1 month)',
      company: 'Studio <b>X</b>',
    }),
    VALID_ENV,
    makeSuccessFetch((body) => {
      sent = body;
    }),
  );
  assert.equal(res.status, 200);
  const html = String(sent?.html);
  assert.match(html, /Vintage Streetwear/);
  assert.match(html, /Hoodies &amp; Sweatshirts/);
  assert.match(html, /US\$6,000-10,000/);
  assert.match(html, /Studio &lt;b&gt;X&lt;\/b&gt;/);
  assert.match(String(sent?.text), /Expected Delivery: Urgent/);
});

test('a PDF attachment is forwarded to Resend as base64 with a sanitized filename', async () => {
  let sent: Record<string, unknown> | undefined;
  const res = await handleInquiryRequest(
    makePostRequest({
      ...SURVEY_BASE,
      attachment: { filename: '../tech pack<1>.PDF', content: TINY_PDF_BASE64 },
    }),
    VALID_ENV,
    makeSuccessFetch((body) => {
      sent = body;
    }),
  );
  assert.equal(res.status, 200);
  const attachments = sent?.attachments as Array<{ filename: string; content: string }>;
  assert.equal(attachments.length, 1);
  assert.equal(attachments[0].content, TINY_PDF_BASE64);
  assert.match(attachments[0].filename, /^[A-Za-z0-9._() -]+\.pdf$/);
  assert.ok(!attachments[0].filename.includes('/'));
  assert.match(String(sent?.html), /attached to this email/);
});

test('rejects attachments that are not real PDFs or are too large', async () => {
  const notPdf = await handleInquiryRequest(
    makePostRequest({
      ...SURVEY_BASE,
      attachment: { filename: 'evil.pdf', content: Buffer.from('MZ binary').toString('base64') },
    }),
    VALID_ENV,
  );
  assert.equal(notPdf.status, 400);

  const badBase64 = await handleInquiryRequest(
    makePostRequest({
      ...SURVEY_BASE,
      attachment: { filename: 'x.pdf', content: 'JVBERi0***' },
    }),
    VALID_ENV,
  );
  assert.equal(badBase64.status, 400);

  // 略超 5MB：请求体仍在上限内，由附件校验返回 400
  const slightlyOver = Buffer.concat([
    Buffer.from('%PDF-1.4\n'),
    Buffer.alloc(5 * 1024 * 1024 + 1024, 65),
  ]);
  const overLimit = await handleInquiryRequest(
    makePostRequest({
      ...SURVEY_BASE,
      attachment: { filename: 'big.pdf', content: slightlyOver.toString('base64') },
    }),
    VALID_ENV,
  );
  assert.equal(overLimit.status, 400);

  // 明显超大：请求体超过上限，直接 413
  const huge = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(8 * 1024 * 1024, 65)]);
  const tooBig = await handleInquiryRequest(
    makePostRequest({
      ...SURVEY_BASE,
      attachment: { filename: 'huge.pdf', content: huge.toString('base64') },
    }),
    VALID_ENV,
  );
  assert.equal(tooBig.status, 413);
});

test('requests without an attachment keep the small body limit', async () => {
  const res = await handleInquiryRequest(
    makePostRequest({
      ...SURVEY_BASE,
      message: 'x'.repeat(40 * 1024),
    }),
    VALID_ENV,
  );
  assert.equal(res.status, 413);
});
