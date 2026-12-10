'use strict';

const store = require('./_lib/store');
const { getClientIp } = require('./_lib/auth');

const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX = 120;
const ipBuckets = new Map();

const ALLOWED_EVENT_TYPES = new Set([
  'pageview',
  'heartbeat',
  'scroll',
  'view_plans',
  'cta_click',
  'plan_select',
  'cycle_select',
  'video_open',
  'video_play',
  'video_complete',
  'faq_open',
  'pause_toggle',
  'checkout_click',
  'page_exit'
]);

function isRateLimited(ip) {
  const now = Date.now();
  let b = ipBuckets.get(ip);
  if (!b || now - b.start > RATE_WINDOW_MS) {
    b = { start: now, count: 1 };
    ipBuckets.set(ip, b);
    return false;
  }
  b.count += 1;
  return b.count > RATE_MAX;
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

  const ip = getClientIp(req);
  if (isRateLimited(ip)) {
    return res.status(429).json({ ok: false, error: 'Too many requests' });
  }

  let body;
  try {
    body = parseBody(req);
  } catch (err) {
    const status = err && err.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400;
    return res.status(status).json({ ok: false, error: 'Invalid JSON payload' });
  }

  const list = Array.isArray(body.events) ? body.events.slice(0, 15) : [body];
  const results = [];

  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const sessionId = typeof item.session_id === 'string' ? item.session_id.trim() : '';
    const eventType = typeof item.event_type === 'string' ? item.event_type.trim().toLowerCase() : '';
    if (!sessionId || !/^[a-zA-Z0-9_-]{8,96}$/.test(sessionId)) continue;
    if (!ALLOWED_EVENT_TYPES.has(eventType)) continue;

    try {
      const r = await store.recordTrackEvent(item);
      results.push(r);
    } catch (err) {
      return res.status(502).json({
        ok: false,
        error: err ? String(err.message || err) : 'Track storage error'
      });
    }
  }

  if (!results.length) {
    return res.status(400).json({ ok: false, error: 'No valid tracking event provided' });
  }

  return res.status(200).json({
    ok: true,
    recorded: results.length,
    storageMode: store.getStorageMode()
  });
};
