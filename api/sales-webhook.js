'use strict';

/**
 * ALM AI - Webhook de Vendas Asaas + Sala de Controle + Notificacao Instantanea no Celular
 *
 * Alinhado 100% ao pacote do Apolo (C:\Users\sonyv\OpenBot\Shared\alm-ai-alerta-vendas\sales-webhook.js)
 * e integrado diretamente ao Web Push (VAPID) da Sala de Controle PWA (/controle) e a correlacao
 * com sessoes alm_lp_sessions (Mini Clarity).
 *
 * Eventos aceitos: PAYMENT_CONFIRMED, PAYMENT_RECEIVED
 */

const crypto = require('node:crypto');
const store = require('./_lib/store');
const webpush = require('./_lib/webpush');

const HANDLED_EVENTS = new Set(['PAYMENT_CONFIRMED', 'PAYMENT_RECEIVED']);
const REQUEST_TIMEOUT_MS = 6000;
const MEMORY_IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;

const processedPaymentsCache = new Map();

// Nova grade oficial ALM AI (fallback quando externalReference vier sem plano/ciclo)
const PRICE_CATALOG = [
  { amount: 97, plan: 'Essencial', cycle: 'Mensal', code: 'essencial' },
  { amount: 247, plan: 'Essencial', cycle: 'Trimestral', code: 'essencial' },
  { amount: 797, plan: 'Essencial', cycle: 'Anual', code: 'essencial' },
  { amount: 197, plan: 'Pro', cycle: 'Mensal', code: 'pro' },
  { amount: 497, plan: 'Pro', cycle: 'Trimestral', code: 'pro' },
  { amount: 1597, plan: 'Pro', cycle: 'Anual', code: 'pro' },
  { amount: 397, plan: 'Escala', cycle: 'Mensal', code: 'escala' },
  { amount: 997, plan: 'Escala', cycle: 'Trimestral', code: 'escala' },
  { amount: 3197, plan: 'Escala', cycle: 'Anual', code: 'escala' }
];

const PLAN_LABELS = {
  essencial: 'Essencial',
  ess: 'Essencial',
  lite: 'Essencial',
  alm_lite: 'Essencial',
  alm_essencial: 'Essencial',
  pro: 'Pro',
  plus: 'Pro',
  alm_plus: 'Pro',
  alm_pro: 'Pro',
  escala: 'Escala',
  esc: 'Escala',
  max: 'Escala',
  alm_max: 'Escala',
  alm_escala: 'Escala'
};

const CYCLE_LABELS = {
  monthly: 'Mensal',
  mensal: 'Mensal',
  month: 'Mensal',
  m: 'Mensal',
  quarterly: 'Trimestral',
  trimestral: 'Trimestral',
  quarter: 'Trimestral',
  tri: 'Trimestral',
  q: 'Trimestral',
  annual: 'Anual',
  yearly: 'Anual',
  year: 'Anual',
  anual: 'Anual',
  a: 'Anual',
  y: 'Anual'
};

const METHOD_LABELS = {
  PIX: 'Pix',
  CREDIT_CARD: 'Cartão',
  DEBIT_CARD: 'Cartão Débito',
  BOLETO: 'Boleto',
  UNDEFINED: 'Não informado'
};

function sanitizeText(val, maxLen = 140) {
  if (typeof val !== 'string') return '';
  return val.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const hA = crypto.createHash('sha256').update(a).digest();
  const hB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hA, hB);
}

function parseBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    if (req.body.length > 65536) throw new Error('PAYLOAD_TOO_LARGE');
    return JSON.parse(req.body);
  }
  return {};
}

function formatBRL(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 'R$ 0,00';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  })
    .format(num)
    .replace(/\u00A0/g, ' ');
}

/**
 * Suporta 4 formatos de externalReference:
 *  1) JSON string: {"plan":"essencial","cycle":"quarterly","utm_campaign":"...","utm_content":"..."}
 *  2) Pipe compacto (Apolo): p=ess|c=tri|cmp=dez26|cnt=ad01|sid=abc
 *  3) Querystring: plan=essencial&cycle=monthly&utm_campaign=...&utm_content=...
 *  4) Nativo ALM-AI: alm:sub:<workspaceId>:<planCode>:<billingPhase>:<agentSlots> (e sufixo opcional |cmp=...|cnt=...|sid=...)
 */
function parseExternalReference(rawRef) {
  const out = {};
  if (!rawRef || typeof rawRef !== 'string') return out;
  const trimmed = rawRef.trim();
  if (!trimmed) return out;

  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
    } catch {}
  }

  // Formato nativo ALM-AI: alm:sub:<workspaceId>:<planCode>:<phase>:<slots>
  if (trimmed.startsWith('alm:')) {
    const [head, ...rest] = trimmed.split('|');
    const parts = head.split(':');
    if (parts[1] === 'sub' && parts[3]) {
      const planRaw = parts[3].toLowerCase();
      // Suporta codigos compostos tipo alm_essencial_quarterly ou alm_lite
      const segs = planRaw.split('_');
      for (const seg of segs) {
        if (PLAN_LABELS[seg]) out.plan = seg;
        if (CYCLE_LABELS[seg]) out.cycle = seg;
      }
      if (!out.plan && PLAN_LABELS[planRaw]) out.plan = planRaw;
    }
    if (rest.length) {
      for (const part of rest) {
        const idx = part.indexOf('=');
        if (idx <= 0) continue;
        const k = part.slice(0, idx).trim();
        let v = part.slice(idx + 1).trim();
        try { v = decodeURIComponent(v); } catch {}
        if (k && v) out[k] = v;
      }
    }
    return out;
  }

  const separator = trimmed.includes('|') ? '|' : '&';
  if (trimmed.includes('=')) {
    for (const part of trimmed.split(separator)) {
      const idx = part.indexOf('=');
      if (idx <= 0) continue;
      const k = part.slice(0, idx).trim();
      let v = part.slice(idx + 1).trim();
      try { v = decodeURIComponent(v); } catch {}
      if (k && v) out[k] = v;
    }
  }
  return out;
}

function resolvePlanAndCycle(refObj, description, value) {
  const rawPlan = sanitizeText(String(refObj.plan || refObj.p || ''), 40).toLowerCase();
  const rawCycle = sanitizeText(String(refObj.cycle || refObj.c || ''), 40).toLowerCase();

  let plan = PLAN_LABELS[rawPlan] || '';
  let cycle = CYCLE_LABELS[rawCycle] || '';

  const descLower = sanitizeText(description || '', 240).toLowerCase();
  if (!plan) {
    if (descLower.includes('escala') || descLower.includes('max')) plan = 'Escala';
    else if (descLower.includes('pro') || descLower.includes('plus')) plan = 'Pro';
    else if (descLower.includes('essencial') || descLower.includes('lite')) plan = 'Essencial';
  }
  if (!cycle) {
    if (descLower.includes('anual') || descLower.includes('annual') || descLower.includes('yearly')) cycle = 'Anual';
    else if (descLower.includes('trimestral') || descLower.includes('quarterly')) cycle = 'Trimestral';
    else if (descLower.includes('mensal') || descLower.includes('monthly')) cycle = 'Mensal';
  }

  const numericVal = Math.round(Number(value));
  if ((!plan || !cycle) && Number.isFinite(numericVal)) {
    const match = PRICE_CATALOG.find((item) => item.amount === numericVal);
    if (match) {
      if (!plan) plan = match.plan;
      if (!cycle) cycle = match.cycle;
    }
  }

  return {
    plan: plan || 'ALM AI',
    planCode: (plan || 'alm_ai').toLowerCase(),
    cycle: cycle || 'Mensal'
  };
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchAsaasCustomerName(customerId) {
  const apiKey = (process.env.ASAAS_API_KEY || '').trim();
  if (!apiKey || !customerId) return '';
  const baseUrl = (process.env.ASAAS_API_BASE_URL || 'https://api.asaas.com/v3').replace(/\/+$/, '');
  try {
    const resp = await fetchWithTimeout(`${baseUrl}/customers/${encodeURIComponent(customerId)}`, {
      method: 'GET',
      headers: { accept: 'application/json', access_token: apiKey }
    });
    if (!resp.ok) return '';
    const data = await resp.json().catch(() => ({}));
    return sanitizeText(data.name || data.company || '', 120);
  } catch {
    return '';
  }
}

function buildNotificationText(sale) {
  const originParts = [sale.utm_campaign, sale.utm_content].filter(Boolean);
  const originText = originParts.length
    ? originParts.join(' / ')
    : sale.utm_source || 'Direto / Orgânico';

  const title = `Nova venda ALM AI: ${sale.amount_formatted}`;
  const body = [
    `Cliente: ${sale.buyer_name}`,
    `Plano: ${sale.plan} · ${sale.cycle}`,
    `Pagamento: ${sale.method} (${sale.amount_formatted})`,
    `Origem: ${originText}`
  ].join('\n');

  return { title, body, originText };
}

async function sendNtfy(title, body, sale) {
  const topicUrl = (process.env.NTFY_TOPIC_URL || '').trim();
  if (!topicUrl) return { channel: 'ntfy', skipped: true };

  const headers = {
    'Content-Type': 'text/plain; charset=utf-8',
    Title: title,
    Priority: 'high',
    Tags: 'moneybag,tada'
  };
  if (process.env.NTFY_TOKEN) headers.Authorization = `Bearer ${process.env.NTFY_TOKEN.trim()}`;
  if (process.env.CONTROL_ROOM_URL) headers.Click = process.env.CONTROL_ROOM_URL.trim();

  const resp = await fetchWithTimeout(topicUrl, { method: 'POST', headers, body });
  return { channel: 'ntfy', ok: resp.ok, status: resp.status, payment_id: sale.payment_id };
}

async function sendPushover(title, body) {
  const token = (process.env.PUSHOVER_APP_TOKEN || '').trim();
  const user = (process.env.PUSHOVER_USER_KEY || '').trim();
  if (!token || !user) return { channel: 'pushover', skipped: true };

  const resp = await fetchWithTimeout('https://api.pushover.net/1/messages.json', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token,
      user,
      title,
      message: body,
      sound: 'cashregister',
      priority: 1,
      url: process.env.CONTROL_ROOM_URL || undefined
    })
  });
  return { channel: 'pushover', ok: resp.ok, status: resp.status };
}

async function sendWhatsAppUazapi(title, body) {
  const baseUrl = (process.env.UAZAPI_BASE_URL || '').replace(/\/+$/, '');
  const token = (process.env.UAZAPI_TOKEN || '').trim();
  const phone = (process.env.ALERT_WHATSAPP_TO || '').replace(/\D/g, '');
  if (!baseUrl || !token || !phone) return { channel: 'whatsapp_uazapi', skipped: true };

  const resp = await fetchWithTimeout(`${baseUrl}/send/text`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', token },
    body: JSON.stringify({ number: phone, text: `*${title}*\n${body}` })
  });
  return { channel: 'whatsapp_uazapi', ok: resp.ok, status: resp.status };
}

async function dispatchAllNotifications(sale) {
  const { title, body } = buildNotificationText(sale);
  const pushPayload = {
    title,
    body,
    url: '/controle#vendas',
    tag: `almai-sale-${sale.payment_id}`
  };

  const results = await Promise.allSettled([
    webpush.broadcastWebPush(store, pushPayload),
    sendNtfy(title, body, sale),
    sendPushover(title, body),
    sendWhatsAppUazapi(title, body)
  ]);

  return results.map((r) =>
    r.status === 'fulfilled'
      ? r.value
      : { ok: false, error: r.reason ? String(r.reason.message || r.reason) : 'unknown' }
  );
}

async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const expectedToken = (process.env.ASAAS_WEBHOOK_TOKEN || '').trim();
  if (!expectedToken) {
    return res.status(503).json({ ok: false, error: 'Webhook token not configured' });
  }

  const receivedToken = sanitizeText(req.headers['asaas-access-token'], 256);
  if (!receivedToken || !safeEqual(receivedToken, expectedToken)) {
    return res.status(401).json({ ok: false, error: 'Unauthorized' });
  }

  let payload;
  try {
    payload = parseBody(req);
  } catch (err) {
    const status = err && err.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400;
    return res.status(status).json({ ok: false, error: 'Invalid JSON payload' });
  }

  const event = sanitizeText(payload.event, 64);
  if (!HANDLED_EVENTS.has(event)) {
    return res.status(200).json({ ok: true, ignored: true, event: event || 'unknown' });
  }

  const payment = payload.payment && typeof payload.payment === 'object' ? payload.payment : null;
  const paymentId = payment ? sanitizeText(payment.id, 128) : '';
  if (!payment || !paymentId) {
    return res.status(400).json({ ok: false, error: 'Missing payment.id' });
  }

  // Checagem rapida de cache em memoria antes de bater no banco
  const now = Date.now();
  for (const [k, ts] of processedPaymentsCache.entries()) {
    if (now - ts > MEMORY_IDEMPOTENCY_TTL_MS) processedPaymentsCache.delete(k);
  }
  if (processedPaymentsCache.has(paymentId)) {
    return res.status(200).json({ ok: true, duplicate: true, payment_id: paymentId });
  }

  const refObj = parseExternalReference(payment.externalReference);
  const amount = Number(payment.value || 0);
  const methodCode = sanitizeText(payment.billingType, 32).toUpperCase();
  const method = METHOD_LABELS[methodCode] || methodCode || 'Não informado';
  const { plan, planCode, cycle } = resolvePlanAndCycle(refObj, payment.description, amount);

  let buyerName = sanitizeText(
    payment.customerName || payload.customer?.name || refObj.buyer_name || refObj.name || '',
    120
  );
  if (!buyerName && payment.customer) {
    buyerName = await fetchAsaasCustomerName(sanitizeText(payment.customer, 128));
  }
  if (!buyerName) buyerName = 'Cliente ALM AI';

  const sale = {
    payment_id: paymentId,
    event,
    buyer_name: buyerName,
    plan,
    plan_code: planCode,
    cycle,
    amount: Number.isFinite(amount) ? Number(amount.toFixed(2)) : 0,
    amount_formatted: formatBRL(amount),
    method,
    utm_source: sanitizeText(refObj.utm_source || refObj.src || '', 80),
    utm_medium: sanitizeText(refObj.utm_medium || refObj.med || '', 80),
    utm_campaign: sanitizeText(refObj.utm_campaign || refObj.cmp || '', 120),
    utm_content: sanitizeText(refObj.utm_content || refObj.cnt || '', 120),
    session_id: sanitizeText(refObj.session_id || refObj.sid || refObj.alm_sid || '', 96),
    confirmed_at: sanitizeText(payment.confirmedDate || payment.paymentDate || new Date().toISOString(), 64)
  };

  try {
    const idempotency = await store.claimSaleAndCorrelate(sale);
    processedPaymentsCache.set(paymentId, now);

    if (idempotency.isDuplicate) {
      return res.status(200).json({ ok: true, duplicate: true, payment_id: paymentId });
    }

    const notifications = await dispatchAllNotifications(sale);
    const activeChannels = notifications.filter((n) => !n.skipped);

    return res.status(200).json({
      ok: true,
      duplicate: false,
      persisted: idempotency.persisted,
      sale,
      notifications: activeChannels.length ? activeChannels : [{ channel: 'none_configured', skipped: true }]
    });
  } catch (err) {
    return res.status(502).json({
      ok: false,
      payment_id: paymentId,
      error: err ? String(err.message || err) : 'Notification dispatch error'
    });
  }
}

handler._internal = {
  parseExternalReference,
  resolvePlanAndCycle,
  buildNotificationText,
  processedPaymentsCache
};

module.exports = handler;
