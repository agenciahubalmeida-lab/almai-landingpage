'use strict';

/**
 * Web Push nativo sem dependencias externas (Node >= 20)
 * Implementa RFC 8291 (aes128gcm) + RFC 8292 (VAPID ES256 JWT).
 * Compativel com iOS Safari PWA (16.4+), Android Chrome, Edge e Firefox.
 */

const crypto = require('node:crypto');

const REQUEST_TIMEOUT_MS = 6000;

function toBase64Url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str) {
  const clean = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = clean.length % 4 ? '='.repeat(4 - (clean.length % 4)) : '';
  return Buffer.from(clean + pad, 'base64');
}

function generateVapidKeyPair() {
  const ecdh = crypto.createECDH('prime256v1');
  ecdh.generateKeys();
  return {
    publicKey: toBase64Url(ecdh.getPublicKey(null, 'uncompressed')),
    privateKey: toBase64Url(ecdh.getPrivateKey())
  };
}

function getVapidConfig() {
  const publicKey = (process.env.VAPID_PUBLIC_KEY || '').trim();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const subject = (process.env.VAPID_SUBJECT || 'mailto:contato@hubalmeida.com.br').trim();
  return {
    configured: Boolean(publicKey && privateKey),
    publicKey,
    privateKey,
    subject
  };
}

function createVapidAuthHeader(endpoint, subject, publicKeyB64Url, privateKeyB64Url) {
  const parsed = new URL(endpoint);
  const audience = `${parsed.protocol}//${parsed.host}`;
  const pubBuf = fromBase64Url(publicKeyB64Url);
  const privBuf = fromBase64Url(privateKeyB64Url);

  if (pubBuf.length !== 65 || pubBuf[0] !== 0x04) {
    throw new Error('INVALID_VAPID_PUBLIC_KEY');
  }
  if (privBuf.length !== 32) {
    throw new Error('INVALID_VAPID_PRIVATE_KEY');
  }

  const x = toBase64Url(pubBuf.subarray(1, 33));
  const y = toBase64Url(pubBuf.subarray(33, 65));
  const d = toBase64Url(privBuf);

  const privateKeyObj = crypto.createPrivateKey({
    key: { kty: 'EC', crv: 'P-256', x, y, d },
    format: 'jwk'
  });

  const header = toBase64Url(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const exp = Math.floor(Date.now() / 1000) + 12 * 60 * 60;
  const payload = toBase64Url(JSON.stringify({ aud: audience, exp, sub: subject }));
  const signingInput = `${header}.${payload}`;
  const signature = crypto.sign('sha256', Buffer.from(signingInput, 'utf8'), {
    key: privateKeyObj,
    dsaEncoding: 'ieee-p1363'
  });

  const jwt = `${signingInput}.${toBase64Url(signature)}`;
  return `vapid t=${jwt}, k=${publicKeyB64Url}`;
}

function encryptWebPushPayload(plaintext, clientP256dhB64Url, clientAuthB64Url) {
  const clientPub = fromBase64Url(clientP256dhB64Url);
  const authSecret = fromBase64Url(clientAuthB64Url);

  if (clientPub.length !== 65 || clientPub[0] !== 0x04) {
    throw new Error('INVALID_SUBSCRIPTION_P256DH');
  }
  if (authSecret.length !== 16) {
    throw new Error('INVALID_SUBSCRIPTION_AUTH');
  }

  const serverEcdh = crypto.createECDH('prime256v1');
  serverEcdh.generateKeys();
  const serverPub = serverEcdh.getPublicKey(null, 'uncompressed');
  const sharedSecret = serverEcdh.computeSecret(clientPub);

  // RFC 8291 Section 3.3
  const keyInfo = Buffer.concat([
    Buffer.from('WebPush: info\0', 'utf8'),
    clientPub,
    serverPub
  ]);
  const ikm = Buffer.from(crypto.hkdfSync('sha256', sharedSecret, authSecret, keyInfo, 32));

  const salt = crypto.randomBytes(16);
  const cekInfo = Buffer.from('Content-Encoding: aes128gcm\0', 'utf8');
  const nonceInfo = Buffer.from('Content-Encoding: nonce\0', 'utf8');
  const cek = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, cekInfo, 16));
  const nonce = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, nonceInfo, 12));

  const dataBuf = Buffer.isBuffer(plaintext) ? plaintext : Buffer.from(String(plaintext), 'utf8');
  const padded = Buffer.concat([dataBuf, Buffer.from([0x02])]);

  const cipher = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const ciphertext = Buffer.concat([cipher.update(padded), cipher.final()]);
  const authTag = cipher.getAuthTag();

  // RFC 8188 header: salt (16) || rs (4) || idlen (1) || keyid (65)
  const rsBuf = Buffer.alloc(4);
  rsBuf.writeUInt32BE(4096, 0);
  const idLenBuf = Buffer.from([serverPub.length]);

  const body = Buffer.concat([salt, rsBuf, idLenBuf, serverPub, ciphertext, authTag]);
  return { body, serverPublicKey: serverPub, salt };
}

async function sendWebPushToSubscription(sub, payloadObj, customVapid) {
  const vapid = customVapid || getVapidConfig();
  if (!vapid.configured) {
    return { ok: false, skipped: true, reason: 'vapid_not_configured' };
  }

  const authHeader = createVapidAuthHeader(sub.endpoint, vapid.subject, vapid.publicKey, vapid.privateKey);
  const encrypted = encryptWebPushPayload(JSON.stringify(payloadObj), sub.p256dh, sub.auth);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const resp = await fetch(sub.endpoint, {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream',
        TTL: '86400',
        Urgency: 'high'
      },
      body: encrypted.body,
      signal: controller.signal
    });
    const gone = resp.status === 404 || resp.status === 410;
    return {
      ok: resp.ok,
      status: resp.status,
      gone,
      endpoint: sub.endpoint
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      gone: false,
      endpoint: sub.endpoint,
      error: err ? String(err.message || err) : 'push_network_error'
    };
  } finally {
    clearTimeout(timer);
  }
}

async function broadcastWebPush(store, payloadObj) {
  const vapid = getVapidConfig();
  if (!vapid.configured) {
    return { channel: 'pwa_webpush', skipped: true, reason: 'vapid_not_configured', sent: 0 };
  }

  const subs = await store.listActivePushSubscriptions();
  if (!subs.length) {
    return { channel: 'pwa_webpush', skipped: true, reason: 'no_active_subscriptions', sent: 0 };
  }

  const settled = await Promise.all(subs.map((s) => sendWebPushToSubscription(s, payloadObj, vapid)));
  const okEndpoints = [];
  for (const r of settled) {
    if (r.ok && r.endpoint) okEndpoints.push(r.endpoint);
    if (r.gone && r.endpoint) await store.deactivatePushSubscription(r.endpoint);
  }
  if (okEndpoints.length) {
    await store.markPushNotified(okEndpoints);
  }

  return {
    channel: 'pwa_webpush',
    ok: okEndpoints.length > 0,
    total: subs.length,
    sent: okEndpoints.length,
    failed: settled.length - okEndpoints.length
  };
}

module.exports = {
  toBase64Url,
  fromBase64Url,
  generateVapidKeyPair,
  getVapidConfig,
  createVapidAuthHeader,
  encryptWebPushPayload,
  sendWebPushToSubscription,
  broadcastWebPush
};
