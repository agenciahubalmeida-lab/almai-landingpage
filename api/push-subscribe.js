'use strict';

const store = require('./_lib/store');
const auth = require('./_lib/auth');
const webpush = require('./_lib/webpush');

function parseBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    if (req.body.length > 8192) throw new Error('PAYLOAD_TOO_LARGE');
    return JSON.parse(req.body);
  }
  return {};
}

function isInternalPushCall(req) {
  const expected = (process.env.CONTROL_ROOM_INTERNAL_TOKEN || '').trim();
  const received = String(req.headers['x-internal-token'] || '').trim();
  return Boolean(expected && received && auth.safeCompareStrings(received, expected));
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  // Disparo interno autorizado (ex.: fluxo n8n do Apolo via CONTROL_ROOM_PUSH_URL)
  if (req.method === 'POST' && isInternalPushCall(req)) {
    let body;
    try {
      body = parseBody(req);
    } catch {
      return res.status(400).json({ ok: false, error: 'Invalid JSON' });
    }
    const payload = {
      title: String(body.title || 'Nova venda ALM AI').slice(0, 120),
      body: String(body.body || 'Venda confirmada no Asaas.').slice(0, 300),
      url: String(body.url || '/controle#vendas').slice(0, 200),
      tag: body.sale?.payment_id ? `almai-sale-${body.sale.payment_id}` : `almai-sale-${Date.now()}`
    };
    const result = await webpush.broadcastWebPush(store, payload);
    return res.status(200).json({ ok: true, result });
  }

  if (!auth.requireControlAuth(req, res)) return;

  let body = {};
  if (req.method === 'POST' || req.method === 'DELETE' || req.method === 'PUT') {
    try {
      body = parseBody(req);
    } catch {
      return res.status(400).json({ ok: false, error: 'Payload inválido' });
    }
  }

  // POST: salvar assinatura Web Push do navegador/celular instalado
  if (req.method === 'POST') {
    const sub = body.subscription || body;
    const endpoint = sub?.endpoint;
    const p256dh = sub?.keys?.p256dh || sub?.p256dh;
    const authKey = sub?.keys?.auth || sub?.auth;
    if (!endpoint || !p256dh || !authKey) {
      return res.status(400).json({ ok: false, error: 'Assinatura push incompleta' });
    }
    try {
      const saved = await store.upsertPushSubscription({
        endpoint,
        p256dh,
        auth: authKey,
        deviceLabel: body.deviceLabel || 'Celular Sala de Controle',
        userAgent: req.headers['user-agent'] || ''
      });
      return res.status(200).json({ ok: true, ...saved });
    } catch (err) {
      return res.status(502).json({ ok: false, error: err ? String(err.message || err) : 'Erro ao salvar push' });
    }
  }

  // DELETE: desativar assinatura
  if (req.method === 'DELETE') {
    if (body.endpoint) {
      await store.deactivatePushSubscription(body.endpoint);
    }
    return res.status(200).json({ ok: true });
  }

  // PUT: disparar push de teste para os dispositivos cadastrados
  if (req.method === 'PUT') {
    const result = await webpush.broadcastWebPush(store, {
      title: 'Teste Sala de Controle ALM AI',
      body: 'Notificações de venda no celular ativas e funcionando!',
      url: '/controle#vendas',
      tag: 'almai-test-' + Date.now()
    });
    return res.status(200).json({ ok: true, result });
  }

  res.setHeader('Allow', 'POST, PUT, DELETE');
  return res.status(405).json({ ok: false, error: 'Method not allowed' });
};
