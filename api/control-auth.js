'use strict';

const auth = require('./_lib/auth');
const webpush = require('./_lib/webpush');

function parseBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    if (req.body.length > 4096) throw new Error('PAYLOAD_TOO_LARGE');
    return JSON.parse(req.body);
  }
  return {};
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'GET') {
    const configured = Boolean((process.env.CONTROL_ROOM_PASS || '').trim());
    const authenticated = configured && auth.isRequestAuthenticated(req);
    const vapid = webpush.getVapidConfig();
    return res.status(200).json({
      ok: true,
      configured,
      authenticated,
      vapidPublicKey: authenticated && vapid.configured ? vapid.publicKey : ''
    });
  }

  if (req.method === 'DELETE') {
    auth.clearAuthCookie(req, res);
    return res.status(200).json({ ok: true, authenticated: false });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const ip = auth.getClientIp(req);
  if (auth.isLoginRateLimited(ip)) {
    return res.status(429).json({ ok: false, error: 'Muitas tentativas. Aguarde alguns minutos.' });
  }

  let body;
  try {
    body = parseBody(req);
  } catch {
    return res.status(400).json({ ok: false, error: 'Payload inválido' });
  }

  const check = auth.verifyPassword(body.password || body.pin || '');
  if (!check.configured) {
    return res.status(503).json({
      ok: false,
      error: 'CONTROL_ROOM_PASS não configurada no servidor.'
    });
  }

  if (!check.valid) {
    auth.recordFailedLogin(ip);
    return res.status(401).json({ ok: false, error: 'Senha ou PIN incorreto.' });
  }

  auth.clearFailedLogins(ip);
  const token = auth.createSessionToken();
  auth.setAuthCookie(req, res, token);

  const vapid = webpush.getVapidConfig();
  return res.status(200).json({
    ok: true,
    authenticated: true,
    vapidPublicKey: vapid.configured ? vapid.publicKey : ''
  });
};
