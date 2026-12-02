'use strict';

const crypto = require('node:crypto');

const GRAPH_API_VERSION = process.env.META_GRAPH_API_VERSION || 'v22.0';
const DEFAULT_PIXEL_ID = '4396005223955499';
const REQUEST_TIMEOUT_MS = 6000;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 60;

const ALLOWED_EVENTS = new Set([
  'PageView',
  'ViewContent',
  'SignupStart',
  'SimulatorStart',
  'SimulatorComplete',
  'FAQOpen',
  'WorkModuleSelect'
]);

const ALLOWED_CUSTOM_KEYS = new Set([
  'content_name',
  'content_category',
  'content_type',
  'content_ids',
  'currency',
  'value',
  'plan',
  'plan_monthly_price',
  'cta_location',
  'scenario',
  'faq_id',
  'module_id',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term'
]);

const ipBuckets = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  const key = ip || 'unknown';
  let bucket = ipBuckets.get(key);
  if (!bucket || now - bucket.start > RATE_LIMIT_WINDOW_MS) {
    bucket = { start: now, count: 1 };
    ipBuckets.set(key, bucket);
    return false;
  }
  bucket.count += 1;
  return bucket.count > RATE_LIMIT_MAX;
}

function getClientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return undefined;
}

function sanitizeString(val, maxLen) {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

function sanitizeUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return undefined;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return undefined;
    // Strip potential PII keys if accidentally present
    for (const key of ['email', 'em', 'phone', 'ph', 'token', 'access_token']) {
      parsed.searchParams.delete(key);
    }
    return parsed.toString().slice(0, 1000);
  } catch {
    return undefined;
  }
}

function sanitizeFbpFbc(val, prefix) {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed.startsWith(prefix) || trimmed.length > 200) return undefined;
  if (!/^[a-zA-Z0-9._-]+$/.test(trimmed)) return undefined;
  return trimmed;
}

function sanitizeCustomData(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!ALLOWED_CUSTOM_KEYS.has(key)) continue;
    if (key === 'content_ids' && Array.isArray(val)) {
      const ids = val
        .filter((item) => typeof item === 'string' && item.trim())
        .slice(0, 10)
        .map((item) => item.trim().slice(0, 64));
      if (ids.length) out.content_ids = ids;
      continue;
    }
    if ((key === 'value' || key === 'plan_monthly_price') && typeof val === 'number' && Number.isFinite(val) && val >= 0) {
      out[key] = Number(val.toFixed(2));
      continue;
    }
    if (typeof val === 'string') {
      const clean = sanitizeString(val, 120);
      if (clean) out[key] = clean;
    }
  }
  return Object.keys(out).length ? out : undefined;
}

function parseBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    if (req.body.length > 16384) throw new Error('PAYLOAD_TOO_LARGE');
    return JSON.parse(req.body);
  }
  return {};
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const clientIp = getClientIp(req);
  if (isRateLimited(clientIp)) {
    return res.status(429).json({ ok: false, error: 'Too many requests' });
  }

  let body;
  try {
    body = parseBody(req);
  } catch (err) {
    const status = err && err.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400;
    return res.status(status).json({ ok: false, error: 'Invalid JSON payload' });
  }

  const eventName = sanitizeString(body.event_name, 64);
  const eventId = sanitizeString(body.event_id, 128);
  if (!eventName || !ALLOWED_EVENTS.has(eventName)) {
    return res.status(400).json({ ok: false, error: 'Unsupported event_name' });
  }
  if (!eventId || !/^[a-zA-Z0-9_-]{8,128}$/.test(eventId)) {
    return res.status(400).json({ ok: false, error: 'Invalid event_id' });
  }

  const accessToken = process.env.META_CAPI_ACCESS_TOKEN;
  const pixelId = process.env.META_PIXEL_ID || DEFAULT_PIXEL_ID;
  if (!accessToken) {
    return res.status(200).json({ ok: false, skipped: true, event_id: eventId, reason: 'capi_token_pending' });
  }

  const eventTime = Math.floor(Date.now() / 1000);
  const eventSourceUrl = sanitizeUrl(body.event_source_url || req.headers.referer);
  const userAgent = sanitizeString(req.headers['user-agent'], 512);
  const fbp = sanitizeFbpFbc(body.fbp, 'fb.');
  const fbc = sanitizeFbpFbc(body.fbc, 'fb.');
  const almSid = sanitizeString(body.alm_sid, 120);
  const customData = sanitizeCustomData(body.custom_data);

  // Enforce semantic rule: SignupStart never sends conversion revenue value
  if (eventName === 'SignupStart' && customData && 'value' in customData) {
    delete customData.value;
    delete customData.currency;
  }

  const userData = {
    country: [crypto.createHash('sha256').update('br').digest('hex')]
  };
  if (clientIp) userData.client_ip_address = clientIp;
  if (userAgent) userData.client_user_agent = userAgent;
  if (fbp) userData.fbp = fbp;
  if (fbc) userData.fbc = fbc;
  if (almSid) {
    userData.external_id = [crypto.createHash('sha256').update(almSid).digest('hex')];
  }

  const eventPayload = {
    event_name: eventName,
    event_time: eventTime,
    event_id: eventId,
    action_source: 'website',
    user_data: userData
  };
  if (eventSourceUrl) eventPayload.event_source_url = eventSourceUrl;
  if (customData) eventPayload.custom_data = customData;

  const graphBody = {
    data: [eventPayload],
    access_token: accessToken
  };

  const configuredTestCode = sanitizeString(process.env.META_TEST_EVENT_CODE, 64);
  if (configuredTestCode) {
    graphBody.test_event_code = configuredTestCode;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const endpoint = `https://graph.facebook.com/${GRAPH_API_VERSION}/${encodeURIComponent(pixelId)}/events`;
    const metaResp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(graphBody),
      signal: controller.signal
    });
    clearTimeout(timeout);

    const metaJson = await metaResp.json().catch(() => ({}));
    if (!metaResp.ok) {
      return res.status(502).json({
        ok: false,
        event_id: eventId,
        error: 'Meta CAPI rejected event',
        meta_status: metaResp.status,
        meta_code: metaJson && metaJson.error ? metaJson.error.code : undefined
      });
    }

    return res.status(200).json({
      ok: true,
      event_id: eventId,
      events_received: metaJson.events_received || 1
    });
  } catch (err) {
    clearTimeout(timeout);
    const isAbort = err && err.name === 'AbortError';
    return res.status(isAbort ? 504 : 502).json({
      ok: false,
      event_id: eventId,
      error: isAbort ? 'Meta CAPI timeout' : 'Meta CAPI network error'
    });
  }
};
