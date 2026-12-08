export interface InquiryEnv {
  TURNSTILE_SECRET_KEY?: string;
  RESEND_API_KEY?: string;
  INQUIRY_FROM_EMAIL?: string;
  INQUIRY_TO_EMAIL?: string;
}

export type InquiryMode = 'contact' | 'product' | 'wishlist' | 'tracking';

export interface WishlistPayloadItem {
  sku: string;
  title: string;
  category: string;
  quantity: number;
}

export interface ValidatedInquiry {
  type: InquiryMode;
  name: string;
  email: string;
  company?: string;
  whatsapp?: string;
  quantity?: string;
  orderNumber?: string;
  message?: string;
  productSku?: string;
  productTitle?: string;
  items: WishlistPayloadItem[];
  pageUrl?: string;
  turnstileToken: string;
}

type ValidationResult =
  | { ok: true; data: ValidatedInquiry; honeypotTriggered: boolean }
  | { ok: false; error: string };

const MAX_BODY_BYTES = 32 * 1024;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_MODES = new Set<InquiryMode>(['contact', 'product', 'wishlist', 'tracking']);

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

function jsonResponse(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: JSON_HEADERS,
  });
}

export function escapeHtml(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function asTrimmedString(value: unknown, maxLen: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

export function validateInquiryPayload(raw: unknown): ValidationResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Invalid JSON request payload.' };
  }

  const record = raw as Record<string, unknown>;
  const honeypot = asTrimmedString(record.website, 200);
  if (honeypot) {
    return {
      ok: true,
      honeypotTriggered: true,
      data: {
        type: 'contact',
        name: 'honeypot',
        email: 'honeypot@example.com',
        items: [],
        turnstileToken: '',
      },
    };
  }

  const rawType = asTrimmedString(record.type, 20);
  if (!rawType || !VALID_MODES.has(rawType as InquiryMode)) {
    return { ok: false, error: 'Unsupported inquiry type.' };
  }
  const type = rawType as InquiryMode;

  const name = asTrimmedString(record.name, 120);
  if (!name) {
    return { ok: false, error: 'Full name is required.' };
  }

  const email = asTrimmedString(record.email, 180);
  if (!email || !EMAIL_PATTERN.test(email)) {
    return { ok: false, error: 'A valid work email address is required.' };
  }

  const orderNumber = asTrimmedString(record.orderNumber, 80);
  if (type === 'tracking' && (!orderNumber || orderNumber.length < 2)) {
    return { ok: false, error: 'A valid PO or order reference number is required.' };
  }

  const message = asTrimmedString(record.message, 4000);
  if (type !== 'tracking' && !message) {
    return { ok: false, error: 'Project details or inquiry message is required.' };
  }

  const items: WishlistPayloadItem[] = [];
  if (record.items !== undefined) {
    if (!Array.isArray(record.items)) {
      return { ok: false, error: 'Wishlist items must be an array.' };
    }
    if (record.items.length > 50) {
      return { ok: false, error: 'Too many wishlist items in one inquiry (max 50).' };
    }
    for (const rawItem of record.items) {
      if (!rawItem || typeof rawItem !== 'object') {
        return { ok: false, error: 'Invalid wishlist item entry.' };
      }
      const itemObj = rawItem as Record<string, unknown>;
      const sku = asTrimmedString(itemObj.sku, 80);
      const title = asTrimmedString(itemObj.title, 200);
      const category = asTrimmedString(itemObj.category, 60) ?? 'general';
      const qty = itemObj.quantity;
      if (!sku || !title || typeof qty !== 'number' || !Number.isInteger(qty) || qty <= 0) {
        return { ok: false, error: 'Each wishlist item requires sku, title, and positive integer quantity.' };
      }
      items.push({ sku, title, category, quantity: qty });
    }
  }

  if (type === 'wishlist' && items.length === 0) {
    return { ok: false, error: 'At least one product is required for a wishlist inquiry.' };
  }

  const turnstileToken = asTrimmedString(record.turnstileToken, 4096) ?? '';

  return {
    ok: true,
    honeypotTriggered: false,
    data: {
      type,
      name,
      email,
      company: asTrimmedString(record.company, 160),
      whatsapp: asTrimmedString(record.whatsapp, 80),
      quantity: asTrimmedString(record.quantity, 160),
      orderNumber,
      message,
      productSku: asTrimmedString(record.productSku, 80),
      productTitle: asTrimmedString(record.productTitle, 200),
      items,
      pageUrl: asTrimmedString(record.pageUrl, 500),
      turnstileToken,
    },
  };
}

export function buildEmailContent(payload: ValidatedInquiry): {
  subject: string;
  html: string;
  text: string;
} {
  const modeLabelMap: Record<InquiryMode, string> = {
    contact: 'Custom Inquiry',
    product: 'Single Style Quote',
    wishlist: 'Combined Wishlist Inquiry',
    tracking: 'Order Tracking Request',
  };

  const label = modeLabelMap[payload.type];
  const subjectSuffix = payload.productSku
    ? ` (${payload.productSku})`
    : payload.orderNumber
      ? ` (PO: ${payload.orderNumber})`
      : payload.type === 'wishlist'
        ? ` (${payload.items.length} Styles)`
        : '';

  const subject = `[Handsome Fashion] ${label}${subjectSuffix} - ${payload.name}`;

  const rows: Array<[string, string]> = [
    ['Inquiry Type', label],
    ['Full Name', payload.name],
    ['Email', payload.email],
  ];
  if (payload.company) rows.push(['Company / Brand', payload.company]);
  if (payload.whatsapp) rows.push(['WhatsApp / Phone', payload.whatsapp]);
  if (payload.orderNumber) rows.push(['PO / Order Number', payload.orderNumber]);
  if (payload.productSku || payload.productTitle) {
    rows.push([
      'Product',
      [payload.productSku, payload.productTitle].filter(Boolean).join(' - '),
    ]);
  }
  if (payload.quantity) rows.push(['Estimated Quantity', payload.quantity]);
  if (payload.pageUrl) rows.push(['Source Page', payload.pageUrl]);

  const rowsHtml = rows
    .map(
      ([k, v]) =>
        `<tr><th align="left" style="padding:8px 12px;border:1px solid #263244;background:#111827;color:#94a3b8;width:180px;">${escapeHtml(k)}</th><td style="padding:8px 12px;border:1px solid #263244;color:#f8fafc;">${escapeHtml(v)}</td></tr>`,
    )
    .join('');

  const wishlistHtml =
    payload.items.length > 0
      ? `
      <h3 style="margin:24px 0 10px;color:#c5d82e;font-size:15px;">Wishlist Items (${payload.items.length})</h3>
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <thead>
          <tr>
            <th align="left" style="padding:8px 10px;border:1px solid #263244;background:#111827;color:#94a3b8;">SKU</th>
            <th align="left" style="padding:8px 10px;border:1px solid #263244;background:#111827;color:#94a3b8;">Style</th>
            <th align="left" style="padding:8px 10px;border:1px solid #263244;background:#111827;color:#94a3b8;">Category</th>
            <th align="right" style="padding:8px 10px;border:1px solid #263244;background:#111827;color:#94a3b8;">Qty</th>
          </tr>
        </thead>
        <tbody>
          ${payload.items
            .map(
              (item) =>
                `<tr>
                  <td style="padding:8px 10px;border:1px solid #263244;color:#c5d82e;">${escapeHtml(item.sku)}</td>
                  <td style="padding:8px 10px;border:1px solid #263244;color:#f8fafc;">${escapeHtml(item.title)}</td>
                  <td style="padding:8px 10px;border:1px solid #263244;color:#94a3b8;">${escapeHtml(item.category)}</td>
                  <td align="right" style="padding:8px 10px;border:1px solid #263244;color:#f8fafc;">${item.quantity}</td>
                </tr>`,
            )
            .join('')}
        </tbody>
      </table>`
      : '';

  const messageHtml = payload.message
    ? `
      <h3 style="margin:24px 0 8px;color:#c5d82e;font-size:15px;">Message / Notes</h3>
      <div style="padding:14px;border:1px solid #263244;background:#111827;color:#f8fafc;white-space:pre-wrap;line-height:1.6;">${escapeHtml(payload.message)}</div>`
    : '';

  const html = `
    <div style="font-family:Arial,sans-serif;background:#0b1120;color:#f8fafc;padding:24px;">
      <div style="max-width:680px;margin:0 auto;background:#182232;border:1px solid #263244;border-radius:12px;padding:24px;">
        <h2 style="margin:0 0 16px;color:#c5d82e;font-size:20px;">Handsome Fashion &mdash; ${escapeHtml(label)}</h2>
        <table style="width:100%;border-collapse:collapse;font-size:13px;">${rowsHtml}</table>
        ${wishlistHtml}
        ${messageHtml}
      </div>
    </div>`.trim();

  const textLines = [
    `Handsome Fashion - ${label}`,
    ...rows.map(([k, v]) => `${k}: ${v}`),
  ];
  if (payload.items.length > 0) {
    textLines.push('', 'Wishlist Items:');
    for (const item of payload.items) {
      textLines.push(`- ${item.sku} | ${item.title} (${item.category}) x ${item.quantity}`);
    }
  }
  if (payload.message) {
    textLines.push('', 'Message:', payload.message);
  }

  return {
    subject,
    html,
    text: textLines.join('\n'),
  };
}

export async function handleInquiryRequest(
  request: Request,
  env: InquiryEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<Response> {
  if (request.method !== 'POST') {
    return jsonResponse(405, { ok: false, error: 'Method not allowed.' });
  }

  const contentType = request.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return jsonResponse(400, { ok: false, error: 'Content-Type must be application/json.' });
  }

  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
    return jsonResponse(413, { ok: false, error: 'Request payload is too large.' });
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBody);
  } catch {
    return jsonResponse(400, { ok: false, error: 'Malformed JSON body.' });
  }

  const validation = validateInquiryPayload(parsedBody);
  if (!validation.ok) {
    return jsonResponse(400, { ok: false, error: validation.error });
  }

  if (validation.honeypotTriggered) {
    return jsonResponse(200, {
      ok: true,
      message: 'Thank you! Your inquiry has been received.',
    });
  }

  const inquiry = validation.data;
  if (!inquiry.turnstileToken) {
    return jsonResponse(400, {
      ok: false,
      error: 'Please complete the human verification challenge before submitting.',
    });
  }

  const turnstileSecret = env.TURNSTILE_SECRET_KEY?.trim();
  const resendApiKey = env.RESEND_API_KEY?.trim();
  const fromEmail = env.INQUIRY_FROM_EMAIL?.trim();
  const toEmail = env.INQUIRY_TO_EMAIL?.trim();

  if (!turnstileSecret || !resendApiKey || !fromEmail || !toEmail) {
    return jsonResponse(500, {
      ok: false,
      error: 'Inquiry service is not configured on the server.',
    });
  }

  const verifyBody = new URLSearchParams({
    secret: turnstileSecret,
    response: inquiry.turnstileToken,
  });
  const clientIp = request.headers.get('CF-Connecting-IP');
  if (clientIp) {
    verifyBody.set('remoteip', clientIp);
  }

  let turnstileValid = false;
  try {
    const verifyRes = await fetchImpl('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: verifyBody.toString(),
    });
    if (verifyRes.ok) {
      const verifyJson = (await verifyRes.json()) as { success?: boolean };
      turnstileValid = verifyJson.success === true;
    }
  } catch {
    return jsonResponse(502, {
      ok: false,
      error: 'Unable to reach verification service. Please try again shortly.',
    });
  }

  if (!turnstileValid) {
    return jsonResponse(403, {
      ok: false,
      error: 'Human verification failed or expired. Please try again.',
    });
  }

  const emailContent = buildEmailContent(inquiry);

  try {
    const resendRes = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: inquiry.email,
        subject: emailContent.subject,
        html: emailContent.html,
        text: emailContent.text,
      }),
    });

    if (!resendRes.ok) {
      console.error('Resend API returned non-OK status:', resendRes.status);
      return jsonResponse(502, {
        ok: false,
        error: 'Unable to deliver inquiry email right now. Please contact us via WhatsApp.',
      });
    }
  } catch {
    console.error('Resend API request failed.');
    return jsonResponse(502, {
      ok: false,
      error: 'Email delivery service is temporarily unavailable.',
    });
  }

  return jsonResponse(200, {
    ok: true,
    message: 'Thank you! Your inquiry has been sent. Our merchandising team will respond within 24 hours.',
  });
}

export const onRequestPost: PagesFunction<InquiryEnv> = async (context) => {
  return handleInquiryRequest(context.request, context.env);
};

export const onRequest: PagesFunction<InquiryEnv> = async (context) => {
  if (context.request.method === 'POST') {
    return handleInquiryRequest(context.request, context.env);
  }
  return jsonResponse(405, { ok: false, error: 'Method not allowed.' });
};
