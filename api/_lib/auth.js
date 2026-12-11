'use strict';

const crypto = require('node:crypto');

const COOKIE_NAME = 'alm_ctrl_session';
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 dias
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILS = 10;

const failedLoginBuckets = new Map();

function getClientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) return xff.split(',')[0].trim();
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) return realIp.trim();
  return req.socket?.remoteAddress || 'unknown';
}

function isLoginRateLimited(ip) {
  const now = Date.now();
  const b = failedLoginBuckets.get(ip);
  if (!b || now - b.start > LOGIN_WINDOW_MS) return false;
  return b.fails >= LOGIN_MAX_FAILS;
}

function recordFailedLogin(ip) {
  const now = Date.now();
  let b = failedLoginBuckets.get(ip);
  if (!b || now - b.start > LOGIN_WINDOW_MS) {
    b = { start: now, fails: 1 };
    failedLoginBuckets.set(ip, b);
    return;
  }
  b.fails += 1;
}

function clearFailedLogins(ip) {
  failedLoginBuckets.delete(ip);
}

function getSigningSecret() {
  const explicit = (process.env.CONTROL_ROOM_COOKIE_SECRET || '').trim();
  const pass = (process.env.CONTROL_ROOM_PASS || '').trim();
  const raw = explicit || pass;
  if (!raw) return '';
  return crypto.createHash('sha256').update(`alm-ctrl-hmac-v1:${raw}`).digest();
}

function safeCompareStrings(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const hA = crypto.createHash('sha256').update(a).digest();
  const hB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hA, hB);
}

function verifyPassword(candidate) {
  const expected = (process.env.CONTROL_ROOM_PASS || '').trim();
  if (!expected) return { configured: false, valid: false };
  if (typeof candidate !== 'string' || !candidate.trim()) return { configured: true, valid: false };
  return { configured: true, valid: safeCompareStrings(candidate.trim(), expected) };
}

function createSessionToken() {
  const secret = getSigningSecret();
  if (!secret) throw new Error('CONTROL_ROOM_PASS_NOT_CONFIGURED');
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const nonce = crypto.randomBytes(12).toString('base64url');
  const payload = `v1.${exp}.${nonce}`;
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token) {
  if (typeof token !== 'string') return false;
  const secret = getSigningSecret();
  if (!secret) return false;
  const parts = token.split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') return false;
  const exp = Number(parts[1]);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  const payload = `${parts[0]}.${parts[1]}.${parts[2]}`;
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return safeCompareStrings(parts[3], expectedSig);
}

function parseCookies(req) {
  const header = req.headers?.cookie || '';
  const out = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}

function isRequestAuthenticated(req) {
  const cookies = parseCookies(req);
  const token = cookies[COOKIE_NAME];
  return verifySessionToken(token);
}

function isHttpsRequest(req) {
  const proto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  if (proto === 'https') return true;
  if (req.socket && req.socket.encrypted) return true;
  return Boolean(process.env.VERCEL);
}

function setAuthCookie(req, res, token) {
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${SESSION_TTL_SECONDS}`,
    'HttpOnly',
    'SameSite=Strict'
  ];
  if (isHttpsRequest(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearAuthCookie(req, res) {
  const parts = [
    `${COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
    'SameSite=Strict'
  ];
  if (isHttpsRequest(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function requireControlAuth(req, res) {
  if (!(process.env.CONTROL_ROOM_PASS || '').trim()) {
    res.status(503).json({ ok: false, error: 'CONTROL_ROOM_PASS not configured' });
    return false;
  }
  if (!isRequestAuthenticated(req)) {
    res.status(401).json({ ok: false, error: 'Unauthorized' });
    return false;
  }
  return true;
}

module.exports = {
  COOKIE_NAME,
  getClientIp,
  isLoginRateLimited,
  recordFailedLogin,
  clearFailedLogins,
  safeCompareStrings,
  verifyPassword,
  createSessionToken,
  verifySessionToken,
  isRequestAuthenticated,
  setAuthCookie,
  clearAuthCookie,
  requireControlAuth
};
