'use strict';

const store = require('./_lib/store');
const auth = require('./_lib/auth');
const webpush = require('./_lib/webpush');

const RANGE_HOURS = {
  '24h': 24,
  '7d': 24 * 7,
  '30d': 24 * 30,
  all: null
};

function getSinceIso(range) {
  const hrs = RANGE_HOURS[range];
  if (!hrs) return null;
  return new Date(Date.now() - hrs * 3600 * 1000).toISOString();
}

function buildTimeSeries(sessions, sales, range) {
  const isHourly = range === '24h';
  const buckets = new Map();
  const now = new Date();
  const count = isHourly ? 24 : (range === '30d' ? 30 : 7);

  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * (isHourly ? 3600 : 86400) * 1000);
    const key = isHourly
      ? `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}T${String(d.getUTCHours()).padStart(2, '0')}`
      : `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    const label = isHourly
      ? `${String(d.getHours()).padStart(2, '0')}h`
      : `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    buckets.set(key, { key, label, visits: 0, checkouts: 0, sales: 0, revenue: 0 });
  }

  for (const s of sessions) {
    const d = new Date(s.first_seen_at || s.last_seen_at);
    if (Number.isNaN(d.getTime())) continue;
    const key = isHourly
      ? `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}T${String(d.getUTCHours()).padStart(2, '0')}`
      : `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    const b = buckets.get(key);
    if (!b) continue;
    b.visits += 1;
    if (s.started_checkout) b.checkouts += 1;
  }

  for (const sale of sales) {
    const d = new Date(sale.created_at);
    if (Number.isNaN(d.getTime())) continue;
    const key = isHourly
      ? `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}T${String(d.getUTCHours()).padStart(2, '0')}`
      : `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    const b = buckets.get(key);
    if (!b) continue;
    b.sales += 1;
    b.revenue = Number((b.revenue + Number(sale.amount_brl || 0)).toFixed(2));
  }

  return Array.from(buckets.values());
}

function buildCreativeRanking(sessions, sales) {
  const map = new Map();

  function getRow(campaign, content, source) {
    const cName = content || campaign || source || 'Direto / Orgânico';
    const key = `${campaign || ''}||${content || ''}||${!campaign && !content ? (source || 'direto') : ''}`;
    if (!map.has(key)) {
      map.set(key, {
        key,
        creative: cName,
        utm_campaign: campaign || '',
        utm_content: content || '',
        utm_source: source || 'direto',
        visits: 0,
        engagedTotal: 0,
        scrollTotal: 0,
        viewedPlans: 0,
        checkouts: 0,
        sales: 0,
        revenue: 0
      });
    }
    return map.get(key);
  }

  for (const s of sessions) {
    const r = getRow(s.utm_campaign, s.utm_content, s.utm_source);
    r.visits += 1;
    r.engagedTotal += Number(s.engaged_seconds || 0);
    r.scrollTotal += Number(s.max_scroll_pct || 0);
    if (s.viewed_plans) r.viewedPlans += 1;
    if (s.started_checkout) r.checkouts += 1;
  }

  for (const sale of sales) {
    const r = getRow(sale.utm_campaign, sale.utm_content, sale.utm_source);
    r.sales += 1;
    r.revenue = Number((r.revenue + Number(sale.amount_brl || 0)).toFixed(2));
  }

  return Array.from(map.values())
    .map((r) => ({
      creative: r.creative,
      utm_campaign: r.utm_campaign,
      utm_content: r.utm_content,
      utm_source: r.utm_source,
      visits: r.visits,
      avgSeconds: r.visits ? Math.round(r.engagedTotal / r.visits) : 0,
      avgScroll: r.visits ? Math.round(r.scrollTotal / r.visits) : 0,
      viewedPlans: r.viewedPlans,
      checkouts: r.checkouts,
      sales: r.sales,
      revenue: r.revenue,
      conversionRate: r.visits ? Number(((r.sales / r.visits) * 100).toFixed(2)) : 0,
      checkoutRate: r.visits ? Number(((r.checkouts / r.visits) * 100).toFixed(2)) : 0
    }))
    .sort((a, b) => (b.revenue - a.revenue) || (b.sales - a.sales) || (b.checkouts - a.checkouts) || (b.visits - a.visits))
    .slice(0, 25);
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  if (!auth.requireControlAuth(req, res)) return;

  const url = new URL(req.url, 'http://localhost');
  const sessionParam = (url.searchParams.get('session') || '').trim();

  // Detalhe sob demanda de 1 sessao especifica ("Mini Clarity")
  if (sessionParam) {
    try {
      const timeline = await store.getSessionTimeline(sessionParam);
      return res.status(200).json({ ok: true, ...timeline });
    } catch (err) {
      return res.status(502).json({ ok: false, error: err ? String(err.message || err) : 'Session read error' });
    }
  }

  const rawRange = (url.searchParams.get('range') || '7d').trim().toLowerCase();
  const range = Object.prototype.hasOwnProperty.call(RANGE_HOURS, rawRange) ? rawRange : '7d';
  const sinceIso = getSinceIso(range);

  try {
    const ds = await store.fetchDashboardDataset(sinceIso);
    const sessions = ds.sessions;
    const sales = ds.sales;
    const totalSessions = sessions.length;
    const nowMs = Date.now();
    const activeNow = sessions.filter((s) => (nowMs - Date.parse(s.last_seen_at || 0)) <= 5 * 60 * 1000).length;

    const totalEngaged = sessions.reduce((acc, s) => acc + Number(s.engaged_seconds || 0), 0);
    const totalScroll = sessions.reduce((acc, s) => acc + Number(s.max_scroll_pct || 0), 0);
    const avgEngagedSeconds = totalSessions ? Math.round(totalEngaged / totalSessions) : 0;
    const avgScrollPct = totalSessions ? Math.round(totalScroll / totalSessions) : 0;

    const scroll25 = sessions.filter((s) => Number(s.max_scroll_pct || 0) >= 25).length;
    const scroll50 = sessions.filter((s) => Number(s.max_scroll_pct || 0) >= 50).length;
    const scroll75 = sessions.filter((s) => Number(s.max_scroll_pct || 0) >= 75).length;
    const scroll100 = sessions.filter((s) => Number(s.max_scroll_pct || 0) >= 98).length;

    const viewedPlans = sessions.filter((s) => s.viewed_plans).length;
    const openedVideo = sessions.filter((s) => s.opened_video).length;
    const clickedCta = sessions.filter((s) => s.clicked_cta).length;
    const startedCheckout = sessions.filter((s) => s.started_checkout).length;

    const totalSales = sales.length;
    const totalRevenue = Number(sales.reduce((acc, s) => acc + Number(s.amount_brl || 0), 0).toFixed(2));
    const avgTicket = totalSales ? Number((totalRevenue / totalSales).toFixed(2)) : 0;
    const conversionRate = totalSessions ? Number(((totalSales / totalSessions) * 100).toFixed(2)) : 0;

    // Distribuicao por dispositivo e por plano clicado
    const devices = { mobile: 0, tablet: 0, desktop: 0 };
    const planClicks = { essencial: 0, pro: 0, escala: 0 };
    const cycleClicks = { monthly: 0, quarterly: 0, annual: 0 };

    for (const s of sessions) {
      if (s.device_type && Object.prototype.hasOwnProperty.call(devices, s.device_type)) {
        devices[s.device_type] += 1;
      }
      if (s.selected_plan && Object.prototype.hasOwnProperty.call(planClicks, s.selected_plan)) {
        planClicks[s.selected_plan] += 1;
      }
      if (s.selected_cycle && Object.prototype.hasOwnProperty.call(cycleClicks, s.selected_cycle)) {
        cycleClicks[s.selected_cycle] += 1;
      }
    }

    // Eventos agrupados por sessao para ja entregar preview rapido no feed
    const eventsBySession = new Map();
    for (const ev of ds.events) {
      if (!eventsBySession.has(ev.session_id)) eventsBySession.set(ev.session_id, []);
      eventsBySession.get(ev.session_id).push(ev);
    }

    const recentSessions = sessions.slice(0, 40).map((s) => ({
      ...s,
      recent_events: (eventsBySession.get(s.session_id) || [])
        .slice()
        .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
        .slice(-12)
    }));

    return res.status(200).json({
      ok: true,
      range,
      generatedAt: new Date().toISOString(),
      infra: {
        storageMode: ds.storageMode,
        pushSubscriptionsCount: ds.pushSubscriptionsCount,
        vapidConfigured: webpush.getVapidConfig().configured,
        asaasWebhookConfigured: Boolean((process.env.ASAAS_WEBHOOK_TOKEN || '').trim())
      },
      kpis: {
        visits: totalSessions,
        activeNow,
        avgEngagedSeconds,
        avgScrollPct,
        viewedPlans,
        openedVideo,
        clickedCta,
        startedCheckout,
        sales: totalSales,
        revenue: totalRevenue,
        avgTicket,
        conversionRate
      },
      funnel: [
        { step: 'Visitas na LP', count: totalSessions, pct: 100 },
        { step: 'Scroll 50%+', count: scroll50, pct: totalSessions ? Math.round((scroll50 / totalSessions) * 100) : 0 },
        { step: 'Viram Planos', count: viewedPlans, pct: totalSessions ? Math.round((viewedPlans / totalSessions) * 100) : 0 },
        { step: 'Clique Checkout', count: startedCheckout, pct: totalSessions ? Math.round((startedCheckout / totalSessions) * 100) : 0 },
        { step: 'Venda Confirmada', count: totalSales, pct: totalSessions ? Number(((totalSales / totalSessions) * 100).toFixed(1)) : 0 }
      ],
      scrollRetention: [
        { milestone: '25%', count: scroll25, pct: totalSessions ? Math.round((scroll25 / totalSessions) * 100) : 0 },
        { milestone: '50%', count: scroll50, pct: totalSessions ? Math.round((scroll50 / totalSessions) * 100) : 0 },
        { milestone: '75%', count: scroll75, pct: totalSessions ? Math.round((scroll75 / totalSessions) * 100) : 0 },
        { milestone: '100%', count: scroll100, pct: totalSessions ? Math.round((scroll100 / totalSessions) * 100) : 0 }
      ],
      series: buildTimeSeries(sessions, sales, range),
      creatives: buildCreativeRanking(sessions, sales),
      devices,
      planClicks,
      cycleClicks,
      recentSessions,
      recentSales: sales.slice(0, 30)
    });
  } catch (err) {
    return res.status(502).json({
      ok: false,
      error: err ? String(err.message || err) : 'Control data error'
    });
  }
};
