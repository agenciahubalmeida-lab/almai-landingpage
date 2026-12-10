'use strict';

const REQUEST_TIMEOUT_MS = 6000;

// Fallback em memoria apenas para ambiente local/teste sem SUPABASE_URL configurado
const mem = {
  sessions: new Map(),
  events: [],
  sales: new Map(),
  pushSubs: new Map(),
  eventSeq: 1,
  saleSeq: 1
};

function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const salesTable = (process.env.SUPABASE_SALES_TABLE || 'alm_sales_alerts').trim();
  return {
    configured: Boolean(url && key),
    url,
    key,
    salesTable
  };
}

function getStorageMode() {
  return getSupabaseConfig().configured ? 'supabase' : 'memory';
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

async function sbRequest(path, { method = 'GET', body, prefer, query } = {}) {
  const cfg = getSupabaseConfig();
  if (!cfg.configured) throw new Error('SUPABASE_NOT_CONFIGURED');
  const qs = query ? `?${query}` : '';
  const headers = {
    apikey: cfg.key,
    Authorization: `Bearer ${cfg.key}`,
    Accept: 'application/json'
  };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (prefer) headers.Prefer = prefer;

  const resp = await fetchWithTimeout(`${cfg.url}/rest/v1/${path}${qs}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  const text = await resp.text();
  let json = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = text;
    }
  }
  return { ok: resp.ok, status: resp.status, data: json };
}

function sanitizeStr(val, max = 140) {
  if (typeof val !== 'string') return '';
  return val.replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
}

function clampInt(val, min, max, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

async function getSessionRaw(sessionId) {
  const cfg = getSupabaseConfig();
  if (!cfg.configured) {
    return mem.sessions.get(sessionId) || null;
  }
  const r = await sbRequest('alm_lp_sessions', {
    query: `session_id=eq.${encodeURIComponent(sessionId)}&limit=1`
  });
  if (r.ok && Array.isArray(r.data) && r.data.length > 0) return r.data[0];
  return null;
}

async function recordTrackEvent(input) {
  const nowIso = new Date().toISOString();
  const sid = sanitizeStr(input.session_id, 96);
  const eventType = sanitizeStr(input.event_type, 40).toLowerCase();
  if (!sid || !eventType) throw new Error('INVALID_TRACK_EVENT');

  const existing = await getSessionRaw(sid);
  const engaged = clampInt(input.engaged_seconds, 0, 86400, 0);
  const maxScroll = clampInt(input.max_scroll_pct ?? input.scroll_pct, 0, 100, 0);
  const deviceType = ['mobile', 'tablet', 'desktop'].includes(input.device_type)
    ? input.device_type
    : (existing?.device_type || 'mobile');

  const mergedSession = {
    session_id: sid,
    first_seen_at: existing?.first_seen_at || nowIso,
    last_seen_at: nowIso,
    engaged_seconds: Math.max(Number(existing?.engaged_seconds || 0), engaged),
    max_scroll_pct: Math.max(Number(existing?.max_scroll_pct || 0), maxScroll),
    device_type: deviceType,
    os_name: sanitizeStr(input.os_name, 40) || existing?.os_name || null,
    browser_name: sanitizeStr(input.browser_name, 40) || existing?.browser_name || null,
    viewport_w: input.viewport_w ? clampInt(input.viewport_w, 0, 10000, null) : (existing?.viewport_w ?? null),
    viewport_h: input.viewport_h ? clampInt(input.viewport_h, 0, 10000, null) : (existing?.viewport_h ?? null),
    landing_path: sanitizeStr(input.landing_path, 120) || existing?.landing_path || '/',
    referrer_host: sanitizeStr(input.referrer_host, 120) || existing?.referrer_host || null,
    utm_source: existing?.utm_source || sanitizeStr(input.utm_source, 80) || null,
    utm_medium: existing?.utm_medium || sanitizeStr(input.utm_medium, 80) || null,
    utm_campaign: existing?.utm_campaign || sanitizeStr(input.utm_campaign, 120) || null,
    utm_content: existing?.utm_content || sanitizeStr(input.utm_content, 120) || null,
    utm_term: existing?.utm_term || sanitizeStr(input.utm_term, 120) || null,
    fbclid: existing?.fbclid || sanitizeStr(input.fbclid, 160) || null,
    viewed_plans: Boolean(existing?.viewed_plans || eventType === 'view_plans' || eventType === 'cycle_select' || eventType === 'checkout_click'),
    opened_video: Boolean(existing?.opened_video || eventType === 'video_open' || eventType === 'video_play'),
    clicked_cta: Boolean(existing?.clicked_cta || eventType === 'cta_click' || eventType === 'checkout_click'),
    started_checkout: Boolean(existing?.started_checkout || eventType === 'checkout_click'),
    selected_plan: sanitizeStr(input.plan_code, 40) || existing?.selected_plan || null,
    selected_cycle: sanitizeStr(input.billing_cycle, 40) || existing?.selected_cycle || null,
    converted: Boolean(existing?.converted),
    converted_amount_brl: existing?.converted_amount_brl ?? null,
    events_count: Number(existing?.events_count || 0) + (eventType === 'heartbeat' ? 0 : 1)
  };

  const shouldStoreEventRow = eventType !== 'heartbeat';
  const eventRow = {
    session_id: sid,
    event_type: eventType,
    label: sanitizeStr(input.label, 120) || null,
    target_url: sanitizeStr(input.target_url, 240) || null,
    plan_code: sanitizeStr(input.plan_code, 40) || null,
    billing_cycle: sanitizeStr(input.billing_cycle, 40) || null,
    scroll_pct: input.scroll_pct !== undefined && input.scroll_pct !== null ? clampInt(input.scroll_pct, 0, 100, null) : null,
    engaged_seconds: engaged,
    meta: input.meta && typeof input.meta === 'object' && !Array.isArray(input.meta) ? input.meta : {}
  };

  const cfg = getSupabaseConfig();
  if (!cfg.configured) {
    mem.sessions.set(sid, mergedSession);
    if (shouldStoreEventRow) {
      mem.events.push({
        id: mem.eventSeq++,
        ...eventRow,
        created_at: nowIso
      });
      if (mem.events.length > 5000) mem.events.splice(0, mem.events.length - 5000);
    }
    return { ok: true, storageMode: 'memory', session_id: sid };
  }

  const upsertRes = await sbRequest('alm_lp_sessions', {
    method: 'POST',
    query: 'on_conflict=session_id',
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: mergedSession
  });
  if (!upsertRes.ok) {
    throw new Error(`SUPABASE_SESSION_UPSERT_${upsertRes.status}`);
  }

  if (shouldStoreEventRow) {
    const evRes = await sbRequest('alm_lp_events', {
      method: 'POST',
      prefer: 'return=minimal',
      body: eventRow
    });
    if (!evRes.ok) {
      throw new Error(`SUPABASE_EVENT_INSERT_${evRes.status}`);
    }
  }

  return { ok: true, storageMode: 'supabase', session_id: sid };
}

async function getSessionTimeline(sessionId) {
  const sid = sanitizeStr(sessionId, 96);
  if (!sid) return { session: null, events: [] };

  const cfg = getSupabaseConfig();
  if (!cfg.configured) {
    const session = mem.sessions.get(sid) || null;
    const events = mem.events
      .filter((e) => e.session_id === sid)
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
      .slice(-80);
    return { session, events };
  }

  const [sRes, eRes] = await Promise.all([
    sbRequest('alm_lp_sessions', { query: `session_id=eq.${encodeURIComponent(sid)}&limit=1` }),
    sbRequest('alm_lp_events', { query: `session_id=eq.${encodeURIComponent(sid)}&order=created_at.asc&limit=80` })
  ]);

  return {
    session: sRes.ok && Array.isArray(sRes.data) ? (sRes.data[0] || null) : null,
    events: eRes.ok && Array.isArray(eRes.data) ? eRes.data : []
  };
}

async function fetchDashboardDataset(sinceIso) {
  const cfg = getSupabaseConfig();
  if (!cfg.configured) {
    const sinceMs = sinceIso ? Date.parse(sinceIso) : 0;
    const sessions = Array.from(mem.sessions.values())
      .filter((s) => !sinceMs || Date.parse(s.first_seen_at) >= sinceMs)
      .sort((a, b) => Date.parse(b.last_seen_at) - Date.parse(a.last_seen_at));
    const sales = Array.from(mem.sales.values())
      .filter((s) => !sinceMs || Date.parse(s.created_at) >= sinceMs)
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    const recentEvents = mem.events
      .filter((e) => !sinceMs || Date.parse(e.created_at) >= sinceMs)
      .slice(-400);
    const activePush = Array.from(mem.pushSubs.values()).filter((p) => p.active);
    return {
      storageMode: 'memory',
      sessions,
      events: recentEvents,
      sales,
      pushSubscriptionsCount: activePush.length
    };
  }

  const sinceFilter = sinceIso ? `&first_seen_at=gte.${encodeURIComponent(sinceIso)}` : '';
  const salesFilter = sinceIso ? `&created_at=gte.${encodeURIComponent(sinceIso)}` : '';
  const eventsFilter = sinceIso ? `&created_at=gte.${encodeURIComponent(sinceIso)}` : '';

  const [sessRes, salesRes, evRes, pushRes] = await Promise.all([
    sbRequest('alm_lp_sessions', {
      query: `select=*${sinceFilter}&order=last_seen_at.desc&limit=1000`
    }),
    sbRequest(cfg.salesTable, {
      query: `select=*${salesFilter}&order=created_at.desc&limit=300`
    }),
    sbRequest('alm_lp_events', {
      query: `select=id,session_id,event_type,label,plan_code,billing_cycle,scroll_pct,engaged_seconds,created_at${eventsFilter}&order=created_at.desc&limit=500`
    }),
    sbRequest('alm_push_subscriptions', {
      query: 'select=id,endpoint&active=eq.true&limit=100'
    })
  ]);

  if (!sessRes.ok) throw new Error(`SUPABASE_READ_SESSIONS_${sessRes.status}`);
  if (!salesRes.ok) throw new Error(`SUPABASE_READ_SALES_${salesRes.status}`);

  return {
    storageMode: 'supabase',
    sessions: Array.isArray(sessRes.data) ? sessRes.data : [],
    sales: Array.isArray(salesRes.data) ? salesRes.data : [],
    events: evRes.ok && Array.isArray(evRes.data) ? evRes.data : [],
    pushSubscriptionsCount: pushRes.ok && Array.isArray(pushRes.data) ? pushRes.data.length : 0
  };
}

async function claimSaleAndCorrelate(sale) {
  // Enriquecer UTMs faltantes pela sessao da LP quando session_id estiver presente
  if (sale.session_id) {
    try {
      const sess = await getSessionRaw(sale.session_id);
      if (sess) {
        if (!sale.utm_source && sess.utm_source) sale.utm_source = sess.utm_source;
        if (!sale.utm_medium && sess.utm_medium) sale.utm_medium = sess.utm_medium;
        if (!sale.utm_campaign && sess.utm_campaign) sale.utm_campaign = sess.utm_campaign;
        if (!sale.utm_content && sess.utm_content) sale.utm_content = sess.utm_content;
      }
    } catch {
      // Nao bloqueia registro de venda
    }
  }

  const row = {
    asaas_payment_id: sale.payment_id,
    asaas_event: sale.event,
    buyer_name: sale.buyer_name,
    plan_code: sale.plan_code,
    plan_label: sale.plan,
    billing_cycle: sale.cycle,
    amount_brl: sale.amount,
    payment_method: sale.method,
    utm_source: sale.utm_source || null,
    utm_medium: sale.utm_medium || null,
    utm_campaign: sale.utm_campaign || null,
    utm_content: sale.utm_content || null,
    session_id: sale.session_id || null
  };

  const cfg = getSupabaseConfig();
  if (!cfg.configured) {
    if (mem.sales.has(sale.payment_id)) {
      return { isDuplicate: true, persisted: false };
    }
    mem.sales.set(sale.payment_id, {
      id: mem.saleSeq++,
      ...row,
      created_at: new Date().toISOString()
    });
    if (sale.session_id && mem.sessions.has(sale.session_id)) {
      const s = mem.sessions.get(sale.session_id);
      s.converted = true;
      s.converted_amount_brl = sale.amount;
      s.started_checkout = true;
      s.last_seen_at = new Date().toISOString();
    }
    return { isDuplicate: false, persisted: false };
  }

  const insRes = await sbRequest(cfg.salesTable, {
    method: 'POST',
    query: 'on_conflict=asaas_payment_id',
    prefer: 'resolution=ignore-duplicates,return=representation',
    body: row
  });
  if (!insRes.ok) {
    throw new Error(`SUPABASE_SALE_INSERT_${insRes.status}`);
  }

  if (Array.isArray(insRes.data) && insRes.data.length === 0) {
    return { isDuplicate: true, persisted: true };
  }

  // Marcar sessao da LP como convertida (melhor esforco)
  if (sale.session_id) {
    await sbRequest('alm_lp_sessions', {
      method: 'PATCH',
      query: `session_id=eq.${encodeURIComponent(sale.session_id)}`,
      prefer: 'return=minimal',
      body: {
        converted: true,
        converted_amount_brl: sale.amount,
        started_checkout: true,
        last_seen_at: new Date().toISOString()
      }
    }).catch(() => {});
  }

  return { isDuplicate: false, persisted: true };
}

async function upsertPushSubscription({ endpoint, p256dh, auth, deviceLabel, userAgent }) {
  const row = {
    endpoint: sanitizeStr(endpoint, 600),
    p256dh: sanitizeStr(p256dh, 200),
    auth: sanitizeStr(auth, 120),
    device_label: sanitizeStr(deviceLabel || 'Celular Luis', 80),
    user_agent: sanitizeStr(userAgent || '', 240) || null,
    active: true
  };
  if (!row.endpoint || !row.p256dh || !row.auth) throw new Error('INVALID_PUSH_SUBSCRIPTION');

  const cfg = getSupabaseConfig();
  if (!cfg.configured) {
    mem.pushSubs.set(row.endpoint, { ...row, created_at: new Date().toISOString() });
    return { ok: true, storageMode: 'memory' };
  }

  const res = await sbRequest('alm_push_subscriptions', {
    method: 'POST',
    query: 'on_conflict=endpoint',
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: row
  });
  if (!res.ok) throw new Error(`SUPABASE_PUSH_UPSERT_${res.status}`);
  return { ok: true, storageMode: 'supabase' };
}

async function deactivatePushSubscription(endpoint) {
  const clean = sanitizeStr(endpoint, 600);
  if (!clean) return;
  const cfg = getSupabaseConfig();
  if (!cfg.configured) {
    const cur = mem.pushSubs.get(clean);
    if (cur) cur.active = false;
    return;
  }
  await sbRequest('alm_push_subscriptions', {
    method: 'PATCH',
    query: `endpoint=eq.${encodeURIComponent(clean)}`,
    prefer: 'return=minimal',
    body: { active: false }
  }).catch(() => {});
}

async function listActivePushSubscriptions() {
  const cfg = getSupabaseConfig();
  if (!cfg.configured) {
    return Array.from(mem.pushSubs.values()).filter((p) => p.active);
  }
  const res = await sbRequest('alm_push_subscriptions', {
    query: 'select=endpoint,p256dh,auth,device_label&active=eq.true&limit=100'
  });
  if (!res.ok || !Array.isArray(res.data)) return [];
  return res.data;
}

async function markPushNotified(endpoints) {
  if (!endpoints || !endpoints.length) return;
  const nowIso = new Date().toISOString();
  const cfg = getSupabaseConfig();
  if (!cfg.configured) {
    for (const ep of endpoints) {
      const item = mem.pushSubs.get(ep);
      if (item) item.last_notified_at = nowIso;
    }
    return;
  }
  for (const ep of endpoints) {
    await sbRequest('alm_push_subscriptions', {
      method: 'PATCH',
      query: `endpoint=eq.${encodeURIComponent(ep)}`,
      prefer: 'return=minimal',
      body: { last_notified_at: nowIso }
    }).catch(() => {});
  }
}

module.exports = {
  getStorageMode,
  getSupabaseConfig,
  recordTrackEvent,
  getSessionTimeline,
  fetchDashboardDataset,
  claimSaleAndCorrelate,
  upsertPushSubscription,
  deactivatePushSubscription,
  listActivePushSubscriptions,
  markPushNotified,
  _mem: mem
};
