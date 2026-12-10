(function () {
  'use strict';

  const state = {
    authenticated: false,
    vapidPublicKey: '',
    range: '7d',
    tab: 'overview',
    data: null,
    expandedSessionId: null,
    refreshTimer: null
  };

  const authScreen = document.getElementById('auth-screen');
  const appScreen = document.getElementById('app-screen');
  const bottomNav = document.getElementById('bottom-nav');
  const loginForm = document.getElementById('login-form');
  const pinInput = document.getElementById('pin-input');
  const loginSubmit = document.getElementById('login-submit');
  const authError = document.getElementById('auth-error');

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatBRL(v) {
    const n = Number(v || 0);
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n);
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.round(Number(sec || 0)));
    if (s < 60) return s + 's';
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return m + 'm ' + String(rem).padStart(2, '0') + 's';
  }

  function formatRelative(iso) {
    if (!iso) return '-';
    const diffSec = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
    if (diffSec < 60) return 'agora';
    if (diffSec < 3600) return Math.floor(diffSec / 60) + 'm atrás';
    if (diffSec < 86400) return Math.floor(diffSec / 3600) + 'h atrás';
    return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }

  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = window.atob(base64);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  function showAuthError(msg) {
    authError.textContent = msg;
    authError.classList.remove('hidden');
  }

  function showApp() {
    authScreen.classList.add('hidden');
    appScreen.classList.remove('hidden');
    bottomNav.classList.remove('hidden');
    if (window.location.hash === '#vendas') switchTab('sales');
    loadDashboard();
    if (state.refreshTimer) clearInterval(state.refreshTimer);
    state.refreshTimer = setInterval(() => {
      if (document.visibilityState === 'visible') loadDashboard(true);
    }, 30000);
    registerServiceWorker();
  }

  function showLogin() {
    authScreen.classList.remove('hidden');
    appScreen.classList.add('hidden');
    bottomNav.classList.add('hidden');
    if (state.refreshTimer) clearInterval(state.refreshTimer);
  }

  async function checkSession() {
    try {
      const r = await fetch('/api/control-auth', { credentials: 'same-origin' });
      const data = await r.json();
      if (!data.configured) {
        showAuthError('CONTROL_ROOM_PASS ainda não configurada nas variáveis de ambiente da Vercel.');
      }
      if (data.authenticated) {
        state.authenticated = true;
        state.vapidPublicKey = data.vapidPublicKey || '';
        showApp();
      } else {
        showLogin();
      }
    } catch {
      showLogin();
    }
  }

  loginForm.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    authError.classList.add('hidden');
    loginSubmit.disabled = true;
    try {
      const r = await fetch('/api/control-auth', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pinInput.value })
      });
      const data = await r.json();
      if (!r.ok || !data.authenticated) {
        showAuthError(data.error || 'Acesso negado.');
        return;
      }
      pinInput.value = '';
      state.authenticated = true;
      state.vapidPublicKey = data.vapidPublicKey || '';
      showApp();
    } catch {
      showAuthError('Erro de conexão com o servidor.');
    } finally {
      loginSubmit.disabled = false;
    }
  });

  document.getElementById('logout-btn').addEventListener('click', async () => {
    await fetch('/api/control-auth', { method: 'DELETE', credentials: 'same-origin' }).catch(() => {});
    state.authenticated = false;
    showLogin();
  });

  function switchTab(tabName) {
    state.tab = tabName;
    ['overview', 'creatives', 'sessions', 'sales'].forEach((t) => {
      const el = document.getElementById('tab-' + t);
      if (el) el.classList.toggle('hidden', t !== tabName);
    });
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
    });
  }

  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
  });

  document.querySelectorAll('#range-pills .range-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.range = btn.getAttribute('data-range') || '7d';
      document.querySelectorAll('#range-pills .range-btn').forEach((b) => b.classList.toggle('active', b === btn));
      loadDashboard();
    });
  });

  document.getElementById('refresh-btn').addEventListener('click', () => loadDashboard());

  async function loadDashboard(silent) {
    try {
      const r = await fetch('/api/control-data?range=' + encodeURIComponent(state.range), {
        credentials: 'same-origin'
      });
      if (r.status === 401) {
        showLogin();
        return;
      }
      const data = await r.json();
      if (!r.ok || !data.ok) return;
      state.data = data;
      renderAll(data);
    } catch {
      if (!silent) {
        document.getElementById('infra-status-text').textContent = 'Falha ao atualizar dados.';
      }
    }
  }

  function renderAll(d) {
    const k = d.kpis;
    document.getElementById('live-online-label').textContent = k.activeNow + ' online agora';
    document.getElementById('last-sync-text').textContent = 'Atualizado ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    document.getElementById('infra-status-text').textContent =
      'Banco: ' + (d.infra.storageMode === 'supabase' ? 'Supabase' : 'Memória local') +
      ' · Push: ' + d.infra.pushSubscriptionsCount + ' disp.' +
      ' · Webhook Asaas: ' + (d.infra.asaasWebhookConfigured ? 'OK' : 'Pendente');

    // KPIs
    document.getElementById('kpi-grid').innerHTML = [
      { label: 'Visitas na LP', val: k.visits, sub: k.activeNow + ' ativos (5m)' },
      { label: 'Permanência', val: formatDuration(k.avgEngagedSeconds), sub: 'tempo ativo médio' },
      { label: 'Scroll médio', val: k.avgScrollPct + '%', sub: k.viewedPlans + ' viram planos' },
      { label: 'Checkout', val: k.startedCheckout, sub: k.openedVideo + ' abriram vídeo' },
      { label: 'Vendas', val: k.sales, sub: 'conv. ' + k.conversionRate + '%', hi: true },
      { label: 'Receita', val: formatBRL(k.revenue), sub: 'ticket ' + formatBRL(k.avgTicket), hi: true }
    ].map((c) =>
      '<div class="kpi-card ' + (c.hi ? 'highlight' : '') + '">' +
        '<div class="kpi-label">' + esc(c.label) + '</div>' +
        '<div class="kpi-value">' + esc(c.val) + '</div>' +
        '<div class="kpi-sub">' + esc(c.sub) + '</div>' +
      '</div>'
    ).join('');

    renderTrafficChart(d.series || []);
    renderBars('funnel-bars', (d.funnel || []).map((f, i) => ({
      label: f.step,
      right: f.count + ' (' + f.pct + '%)',
      pct: f.pct,
      cls: i === 4 ? 'green' : (i === 3 ? 'orange' : '')
    })));
    renderBars('scroll-bars', (d.scrollRetention || []).map((s) => ({
      label: 'Chegaram em ' + s.milestone,
      right: s.count + ' (' + s.pct + '%)',
      pct: s.pct,
      cls: s.milestone === '100%' ? 'orange' : ''
    })));

    const totalDev = Math.max(1, (d.devices.mobile || 0) + (d.devices.tablet || 0) + (d.devices.desktop || 0));
    const totalPlans = Math.max(1, (d.planClicks.essencial || 0) + (d.planClicks.pro || 0) + (d.planClicks.escala || 0));
    renderBars('device-plan-bars', [
      { label: 'Mobile', right: (d.devices.mobile || 0) + ' (' + Math.round(((d.devices.mobile || 0) / totalDev) * 100) + '%)', pct: Math.round(((d.devices.mobile || 0) / totalDev) * 100) },
      { label: 'Desktop', right: (d.devices.desktop || 0) + ' (' + Math.round(((d.devices.desktop || 0) / totalDev) * 100) + '%)', pct: Math.round(((d.devices.desktop || 0) / totalDev) * 100) },
      { label: 'Cliques Essencial', right: String(d.planClicks.essencial || 0), pct: Math.round(((d.planClicks.essencial || 0) / totalPlans) * 100), cls: 'orange' },
      { label: 'Cliques Pro', right: String(d.planClicks.pro || 0), pct: Math.round(((d.planClicks.pro || 0) / totalPlans) * 100), cls: 'orange' },
      { label: 'Cliques Escala', right: String(d.planClicks.escala || 0), pct: Math.round(((d.planClicks.escala || 0) / totalPlans) * 100), cls: 'green' }
    ]);

    renderCreatives(d.creatives || []);
    renderSessions(d.recentSessions || []);
    renderSales(d.recentSales || [], k.revenue);
    updatePushUI(d.infra);
  }

  function renderBars(elId, rows) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.innerHTML = rows.map((r) =>
      '<div class="bar-row">' +
        '<div class="bar-meta"><span>' + esc(r.label) + '</span><span class="mono" style="font-size:11px;">' + esc(r.right) + '</span></div>' +
        '<div class="bar-track"><div class="bar-fill ' + (r.cls || '') + '" style="width:' + Math.max(0, Math.min(100, r.pct || 0)) + '%"></div></div>' +
      '</div>'
    ).join('');
  }

  function renderTrafficChart(series) {
    const wrap = document.getElementById('traffic-chart-wrap');
    if (!series.length) {
      wrap.innerHTML = '<div class="empty-state">Sem dados neste período ainda.</div>';
      return;
    }
    const maxV = Math.max(1, ...series.map((s) => Math.max(s.visits || 0, s.sales || 0)));
    const w = 640;
    const h = 185;
    const padB = 26;
    const padT = 14;
    const chartH = h - padB - padT;
    const step = w / series.length;
    const barW = Math.max(4, Math.min(26, step * 0.54));

    const bars = series.map((pt, i) => {
      const x = i * step + (step - barW) / 2;
      const vh = Math.round(((pt.visits || 0) / maxV) * chartH);
      const sh = Math.round(((pt.sales || 0) / maxV) * chartH);
      const showLabel = series.length <= 10 || i % Math.ceil(series.length / 7) === 0 || i === series.length - 1;
      return (
        '<rect x="' + x.toFixed(1) + '" y="' + (padT + chartH - vh).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(2, vh) + '" rx="4" fill="#1F4FD8" opacity="0.88"><title>' + esc(pt.label + ': ' + pt.visits + ' visitas, ' + pt.checkouts + ' checkouts, ' + pt.sales + ' vendas') + '</title></rect>' +
        (pt.sales > 0 ? '<rect x="' + (x + barW * 0.25).toFixed(1) + '" y="' + (padT + chartH - Math.max(6, sh)).toFixed(1) + '" width="' + (barW * 0.5).toFixed(1) + '" height="' + Math.max(6, sh) + '" rx="3" fill="#34D399"/>' : '') +
        (showLabel ? '<text x="' + (x + barW / 2).toFixed(1) + '" y="' + (h - 6) + '" text-anchor="middle" fill="rgba(239,230,210,0.58)" font-size="10" font-family="Space Mono, monospace">' + esc(pt.label) + '</text>' : '')
      );
    }).join('');

    wrap.innerHTML =
      '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none">' +
        '<line x1="0" y1="' + (padT + chartH) + '" x2="' + w + '" y2="' + (padT + chartH) + '" stroke="rgba(239,230,210,0.14)" />' +
        bars +
      '</svg>';
  }

  function renderCreatives(list) {
    const el = document.getElementById('creatives-list');
    if (!list.length) {
      el.innerHTML = '<div class="empty-state">Nenhuma visita com UTM registrada neste período ainda.</div>';
      return;
    }
    el.innerHTML = list.map((c, idx) =>
      '<div class="creative-row">' +
        '<div>' +
          '<div class="creative-name">' + (idx === 0 && c.revenue > 0 ? '🏆 ' : '') + esc(c.creative) + '</div>' +
          '<div class="creative-sub">' + esc([c.utm_source, c.utm_campaign, c.utm_content].filter(Boolean).join(' · ') || 'Tráfego direto') + '</div>' +
        '</div>' +
        '<div class="metric-col"><strong>' + c.visits + '</strong><span>VISITAS</span></div>' +
        '<div class="metric-col"><strong>' + formatDuration(c.avgSeconds) + '</strong><span>PERM.</span></div>' +
        '<div class="metric-col"><strong>' + c.avgScroll + '%</strong><span>SCROLL</span></div>' +
        '<div class="metric-col"><strong>' + c.checkouts + '</strong><span>CHECKOUT</span></div>' +
        '<div class="metric-col"><strong style="color:var(--verde);">' + formatBRL(c.revenue) + '</strong><span>' + c.sales + ' VENDAS</span></div>' +
      '</div>'
    ).join('');
  }

  const EVENT_LABELS = {
    pageview: 'Entrou na página',
    scroll: 'Rolou a página',
    view_plans: 'Viu os planos',
    cycle_select: 'Trocou ciclo de pagamento',
    video_open: 'Abriu vídeo demo',
    video_play: 'Deu play no vídeo',
    video_complete: 'Terminou vídeo demo',
    faq_open: 'Abriu dúvida no FAQ',
    pause_toggle: 'Testou Pausa IA 1 clique',
    cta_click: 'Clicou em CTA',
    checkout_click: 'Foi para o Checkout',
    page_exit: 'Saiu da página'
  };

  function renderSessions(sessions) {
    const el = document.getElementById('sessions-list');
    if (!sessions.length) {
      el.innerHTML = '<div class="empty-state">Nenhuma sessão capturada neste período.</div>';
      return;
    }
    el.innerHTML = sessions.map((s) => {
      const origin = [s.utm_campaign, s.utm_content].filter(Boolean).join(' / ') || s.utm_source || 'Direto';
      const devIcon = s.device_type === 'desktop' ? '💻' : (s.device_type === 'tablet' ? '📱' : '📲');
      const isOpen = state.expandedSessionId === s.session_id;
      const stepsHtml = isOpen
        ? '<div class="journey-box">' +
            ((s.recent_events && s.recent_events.length)
              ? s.recent_events.map((ev) =>
                  '<div class="journey-step">' +
                    '<span><strong>' + esc(EVENT_LABELS[ev.event_type] || ev.event_type) + '</strong>' + (ev.label ? ' · ' + esc(ev.label) : '') + '</span>' +
                    '<span class="mono" style="font-size:10px;color:var(--muted);">' + formatDuration(ev.engaged_seconds) + '</span>' +
                  '</div>'
                ).join('')
              : '<div style="font-size:11.5px;color:var(--muted);">Sem eventos adicionais registrados.</div>') +
          '</div>'
        : '';

      return (
        '<article class="session-card" data-sid="' + esc(s.session_id) + '">' +
          '<div class="session-top">' +
            '<div>' +
              '<div style="font-size:13.5px;font-weight:700;">' + devIcon + ' ' + esc(origin) + '</div>' +
              '<div class="mono" style="font-size:10px;color:var(--muted);margin-top:2px;">' + esc((s.os_name || '') + ' · ' + (s.browser_name || '')) + ' · ' + formatRelative(s.last_seen_at) + '</div>' +
            '</div>' +
            '<div style="text-align:right;">' +
              '<div style="font-size:13.5px;font-weight:700;">' + formatDuration(s.engaged_seconds) + '</div>' +
              '<div class="mono" style="font-size:10px;color:var(--muted);">Scroll ' + (s.max_scroll_pct || 0) + '%</div>' +
            '</div>' +
          '</div>' +
          '<div class="session-badges">' +
            (s.opened_video ? '<span class="chip blue">▶ Vídeo</span>' : '') +
            (s.viewed_plans ? '<span class="chip">Planos</span>' : '') +
            (s.started_checkout ? '<span class="chip orange">Checkout ' + esc(s.selected_plan || '') + ' ' + esc(s.selected_cycle || '') + '</span>' : '') +
            (s.converted ? '<span class="chip green">✓ Comprou ' + formatBRL(s.converted_amount_brl) + '</span>' : '') +
            '<span class="chip">' + (s.events_count || 0) + ' eventos</span>' +
          '</div>' +
          stepsHtml +
        '</article>'
      );
    }).join('');

    el.querySelectorAll('.session-card').forEach((card) => {
      card.addEventListener('click', () => {
        const sid = card.getAttribute('data-sid');
        state.expandedSessionId = state.expandedSessionId === sid ? null : sid;
        renderSessions(sessions);
      });
    });
  }

  function renderSales(sales, totalRevenue) {
    document.getElementById('sales-total-badge').textContent = formatBRL(totalRevenue);
    const el = document.getElementById('sales-list');
    if (!sales.length) {
      el.innerHTML = '<div class="empty-state">Nenhuma venda confirmada neste período ainda. Assim que o Asaas confirmar um pagamento, ela aparece aqui e dispara alerta no seu celular.</div>';
      return;
    }
    el.innerHTML = sales.map((s) => {
      const origin = [s.utm_campaign, s.utm_content].filter(Boolean).join(' / ') || s.utm_source || 'Direto';
      return (
        '<div class="sale-card">' +
          '<div>' +
            '<div style="font-size:14.5px;font-weight:700;">' + esc(s.buyer_name) + '</div>' +
            '<div class="mono" style="font-size:10.5px;color:var(--muted);margin-top:3px;">' +
              esc(s.plan_label + ' · ' + s.billing_cycle + ' · ' + s.payment_method) +
            '</div>' +
            '<div class="mono" style="font-size:10px;color:#FDBA74;margin-top:3px;">Origem: ' + esc(origin) + ' · ' + formatRelative(s.created_at) + '</div>' +
          '</div>' +
          '<div class="sale-amount">' + formatBRL(s.amount_brl) + '</div>' +
        '</div>'
      );
    }).join('');
  }

  /* ================= PWA SERVICE WORKER + WEB PUSH (VAPID) ================= */
  let swReg = null;

  async function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    try {
      swReg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      updatePushButtonFromBrowser();
    } catch {}
  }

  async function updatePushButtonFromBrowser() {
    const topBtn = document.getElementById('push-toggle-btn');
    const actBtn = document.getElementById('push-activate-btn');
    if (!swReg || !('PushManager' in window)) return;
    try {
      const sub = await swReg.pushManager.getSubscription();
      if (sub) {
        topBtn.classList.remove('accent');
        topBtn.classList.add('ok');
        topBtn.textContent = '🔔 Ativo';
        actBtn.textContent = 'Alertas ativos neste celular ✓';
        document.getElementById('push-banner-title').textContent = 'Celular pronto para receber alertas de venda';
      }
    } catch {}
  }

  function updatePushUI(infra) {
    if (!infra.vapidConfigured) {
      document.getElementById('push-banner-sub').textContent =
        'Configure VAPID_PUBLIC_KEY e VAPID_PRIVATE_KEY na Vercel para ativar o Web Push nativo neste celular.';
    }
  }

  async function subscribePhonePush() {
    const actBtn = document.getElementById('push-activate-btn');
    if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) {
      alert('Este navegador não suporta Web Push. No iPhone, adicione a página à Tela de Início primeiro.');
      return;
    }
    if (!state.vapidPublicKey) {
      alert('Chaves VAPID ainda não configuradas no servidor (VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY).');
      return;
    }

    actBtn.disabled = true;
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        alert('Permissão de notificação não concedida.');
        return;
      }
      if (!swReg) swReg = await navigator.serviceWorker.ready;
      const sub = await swReg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(state.vapidPublicKey)
      });

      const r = await fetch('/api/push-subscribe', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscription: sub.toJSON(),
          deviceLabel: /iPhone|iPad/i.test(navigator.userAgent) ? 'iPhone Luis' : (/Android/i.test(navigator.userAgent) ? 'Android Luis' : 'Navegador Sala de Controle')
        })
      });
      if (!r.ok) {
        const err = await r.json().catch(() => ({}));
        alert('Erro ao registrar dispositivo: ' + (err.error || r.status));
        return;
      }
      await updatePushButtonFromBrowser();
      loadDashboard(true);
    } catch (err) {
      alert('Falha ao ativar push: ' + (err && err.message ? err.message : err));
    } finally {
      actBtn.disabled = false;
    }
  }

  document.getElementById('push-toggle-btn').addEventListener('click', () => {
    switchTab('sales');
    subscribePhonePush();
  });
  document.getElementById('push-activate-btn').addEventListener('click', subscribePhonePush);

  document.getElementById('push-test-btn').addEventListener('click', async () => {
    const btn = document.getElementById('push-test-btn');
    btn.disabled = true;
    try {
      const r = await fetch('/api/push-subscribe', { method: 'PUT', credentials: 'same-origin' });
      const data = await r.json();
      if (data.ok && data.result && data.result.sent > 0) {
        alert('Push de teste enviado para ' + data.result.sent + ' dispositivo(s)!');
      } else {
        alert('Nenhum dispositivo ativo ou VAPID pendente (' + (data.result?.reason || 'verifique env vars') + ').');
      }
    } catch {
      alert('Erro ao enviar push de teste.');
    } finally {
      btn.disabled = false;
    }
  });

  checkSession();
})();
