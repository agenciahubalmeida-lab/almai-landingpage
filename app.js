(function () {
  'use strict';

  document.documentElement.classList.add('js-ready');

  const LP_CONFIG = window.ALM_LP_CONFIG || {};
  const CHECKOUT_BASE = LP_CONFIG.checkoutBaseUrl || 'https://almai.hubalmeida.com.br/checkout';
  const REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ============================================================================
   * 1. ANIMAÇÃO CONTÍNUA DAS 4 NOTIFICAÇÕES DO HERO (COPY V6 OFICIAL DUDU)
   * ========================================================================== */
  const heroEvents = [
    {
      status: 'ALM AI · AGENDAMENTO AO VIVO',
      tag: 'Google Calendar · Agora',
      tagClass: '',
      title: 'Reunião marcada · Carla Mendes',
      body: 'Mandou foto no WhatsApp. IA respondeu em 4s e confirmou Qui 14h30 na agenda.',
      isPixBox: false,
      pillMain: 'Google Calendar · Qui 14h30 ✓',
      pillDot: '',
      pillSecK: 'KANBAN',
      pillSecV: '+1 Agendado',
      histBadge: 'AGENDA ✓',
      histClass: 'cal',
      histText: '<strong>Reunião marcada · Carla Mendes</strong> · Qui 14h30',
      histTime: '21:47'
    },
    {
      status: 'ALM AI · PIX & VENDA FECHADA',
      tag: 'Pix recebido · +R$ 380,00',
      tagClass: 'pix',
      title: 'Venda fechada · Lucas R.',
      body: 'Pagou pelo link enviado pela ALM AI. Movido para "Fechado" no Kanban.',
      isPixBox: true,
      pillMain: 'Pix recebido · +R$ 380,00 ✓',
      pillDot: 'green',
      pillSecK: 'KANBAN',
      pillSecV: 'Movido p/ Fechado',
      histBadge: 'PIX +R$ 380',
      histClass: '',
      histText: '<strong>Venda fechada · Lucas R.</strong> · Movido p/ Fechado',
      histTime: '21:49'
    },
    {
      status: 'ALM AI · RETOMADA 48H CONVERTIDA',
      tag: 'Follow-up 48h · +R$ 620,00',
      tagClass: 'followup',
      title: 'Orçamento recuperado · Rafael T.',
      body: 'IA retomou conversa parada há 2 dias. Cliente fechou no Pix na hora.',
      isPixBox: true,
      pillMain: 'Follow-up 48h · +R$ 620,00 ✓',
      pillDot: 'orange',
      pillSecK: 'RETOMADA',
      pillSecV: 'Pix na hora',
      histBadge: '48H +R$ 620',
      histClass: 'fu',
      histText: '<strong>Orçamento recuperado · Rafael T.</strong> · Pix na hora',
      histTime: '21:52'
    },
    /* CAMADA SAZONAL FIM DE ANO: TROCAR EM 28/12 -> tag: 'Fora do expediente · 22h15', body: 'Chamou à noite fora do horário. IA tirou dúvidas e reservou Sex 10h00.' */
    {
      status: 'ALM AI · ATENDIMENTO NO RECESSO',
      tag: 'Recesso · 22h15',
      tagClass: 'recesso',
      title: 'Agenda confirmada · Marina Costa',
      body: 'Chamou no recesso de fim de ano. IA tirou dúvidas e reservou Sex 10h00.',
      isPixBox: false,
      pillMain: 'Reservado · Sex 10h00 + Resumo ✓',
      pillDot: '',
      pillSecK: 'RECESSO',
      pillSecV: '24h no ar',
      histBadge: '22H15 ✓',
      histClass: 'cal',
      histText: '<strong>Agenda confirmada · Marina Costa</strong> · Sex 10h00',
      histTime: '22:15'
    }
  ];

  let currentHeroIdx = 0;
  let heroTimer = null;

  const cardEl = document.getElementById('hero-active-card');
  const progEl = document.getElementById('hero-progress-bar');
  const statusEl = document.getElementById('hero-status-label');
  const notifBoxEl = document.getElementById('hero-notif-box');
  const tagPillEl = document.getElementById('hero-tag-pill');
  const stepCounterEl = document.getElementById('hero-step-counter');
  const titleEl = document.getElementById('hero-notif-title');
  const bodyEl = document.getElementById('hero-notif-body');
  const pillMainEl = document.getElementById('hero-pill-main');
  const pillMainTextEl = document.getElementById('hero-pill-main-text');
  const pillDotEl = document.getElementById('hero-pill-dot');
  const pillSecEl = document.getElementById('hero-pill-sec');
  const pillSecKEl = document.getElementById('hero-pill-sec-k');
  const pillSecVEl = document.getElementById('hero-pill-sec-v');
  const historyStackEl = document.getElementById('hero-history-stack');
  const stepDots = document.querySelectorAll('#hero-step-dots .gc-step-dot');

  function renderHeroEvent(idx, animate) {
    if (!cardEl) return;
    const ev = heroEvents[idx];
    const next1 = heroEvents[(idx + heroEvents.length - 1) % heroEvents.length];
    const next2 = heroEvents[(idx + heroEvents.length - 2) % heroEvents.length];

    statusEl.textContent = ev.status;
    tagPillEl.textContent = ev.tag;
    tagPillEl.className = 'notif-tag-pill' + (ev.tagClass ? ' ' + ev.tagClass : '');
    stepCounterEl.textContent = '0' + (idx + 1) + '/04';
    titleEl.textContent = ev.title;
    bodyEl.textContent = ev.body;
    notifBoxEl.className = 'notif-main-box' + (ev.isPixBox ? ' is-pix' : '');

    pillMainTextEl.textContent = ev.pillMain;
    pillDotEl.className = 'pill-dot' + (ev.pillDot ? ' ' + ev.pillDot : '');
    pillSecKEl.textContent = ev.pillSecK;
    pillSecVEl.textContent = ev.pillSecV;

    stepDots.forEach((d, i) => d.classList.toggle('active', i === idx));

    historyStackEl.innerHTML =
      '<div class="history-toast ' + (animate ? 'entering' : '') + '">' +
        '<div class="history-toast-left">' +
          '<span class="history-badge ' + next1.histClass + '">' + next1.histBadge + '</span>' +
          '<span>' + next1.histText + '</span>' +
        '</div>' +
        '<span class="mono" style="font-size:9px;opacity:0.65;">' + next1.histTime + '</span>' +
      '</div>' +
      '<div class="history-toast older">' +
        '<div class="history-toast-left">' +
          '<span class="history-badge ' + next2.histClass + '">' + next2.histBadge + '</span>' +
          '<span>' + next2.histText + '</span>' +
        '</div>' +
        '<span class="mono" style="font-size:9px;opacity:0.65;">' + next2.histTime + '</span>' +
      '</div>';

    if (animate && !REDUCED_MOTION) {
      cardEl.classList.remove('is-entering');
      pillMainEl.classList.remove('pop');
      pillSecEl.classList.remove('pop');
      progEl.classList.remove('running');
      void cardEl.offsetWidth;
      cardEl.classList.add('is-entering');
      pillMainEl.classList.add('pop');
      pillSecEl.classList.add('pop');
      progEl.classList.add('running');
    } else if (progEl) {
      progEl.style.transform = 'scaleX(0.45)';
    }
  }

  function startHeroLoop() {
    if (REDUCED_MOTION) return;
    if (heroTimer) clearInterval(heroTimer);
    heroTimer = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      currentHeroIdx = (currentHeroIdx + 1) % heroEvents.length;
      renderHeroEvent(currentHeroIdx, true);
    }, 2600);
  }

  if (cardEl) {
    renderHeroEvent(currentHeroIdx, !REDUCED_MOTION);
    startHeroLoop();
    stepDots.forEach((dot) => {
      dot.addEventListener('click', () => {
        currentHeroIdx = parseInt(dot.getAttribute('data-step'), 10) || 0;
        renderHeroEvent(currentHeroIdx, true);
        startHeroLoop();
      });
    });
  }

  /* ============================================================================
   * 2. BENTO KANBAN COM TRANSIÇÃO SUAVE DE COLUNA
   * ========================================================================== */
  const kbStates = [
    {
      counts: ['04', '03', '04'],
      targetCol: 0,
      cols: [
        '<div class="kb-item just-moved" style="border-color:rgba(31,79,216,0.4);"><strong>Lucas R.</strong><br><span style="color:var(--azul);font-weight:700;font-size:10px;">Link Pix enviado · R$ 380</span></div>' +
        '<div class="kb-item"><strong>Carla M.</strong><br><span style="color:var(--tinta-soft);font-size:10px;">Foto lida · R$ 380</span></div>',
        '<div class="kb-item blue"><strong>Marina C.</strong><br><span style="opacity:0.88;font-size:10px;">Sex 10:00 · Sync</span></div>',
        '<div class="kb-item"><strong>Rafael T.</strong><br><span style="color:var(--laranja);font-weight:700;font-size:10px;">Pix R$ 620 ✓</span></div>'
      ]
    },
    {
      counts: ['03', '04', '04'],
      targetCol: 1,
      cols: [
        '<div class="kb-item"><strong>Lucas R.</strong><br><span style="color:var(--tinta-soft);font-size:10px;">Aguardando Pix</span></div>',
        '<div class="kb-item blue just-moved"><strong>Carla M.</strong><br><span style="opacity:0.92;font-size:10px;">Qui 14:30 · Calendar ✓</span></div>' +
        '<div class="kb-item"><strong>Marina C.</strong><br><span style="color:var(--tinta-soft);font-size:10px;">Sex 10:00 · Sync</span></div>',
        '<div class="kb-item"><strong>Rafael T.</strong><br><span style="color:var(--laranja);font-weight:700;font-size:10px;">Pix R$ 620 ✓</span></div>'
      ]
    },
    {
      counts: ['02', '04', '05'],
      targetCol: 2,
      cols: [
        '<div class="kb-item"><strong>Novo lead</strong><br><span style="color:var(--tinta-soft);font-size:10px;">Catálogo enviado</span></div>',
        '<div class="kb-item blue"><strong>Carla M.</strong><br><span style="opacity:0.92;font-size:10px;">Qui 14:30 · Calendar ✓</span></div>',
        '<div class="kb-item closed-pix just-moved"><strong>Lucas R.</strong><br><span style="color:var(--verde-vivo);font-weight:700;font-size:10px;">Pix R$ 380 ✓ Fechado</span></div>' +
        '<div class="kb-item"><strong>Rafael T.</strong><br><span style="color:var(--tinta-soft);font-size:10px;">Pix R$ 620 ✓</span></div>'
      ]
    }
  ];

  let kbIdx = 2;
  const kbBoard = document.getElementById('bento-kanban-board');
  function renderKanban(i) {
    if (!kbBoard) return;
    const st = kbStates[i];
    for (let c = 0; c < 3; c++) {
      const cnt = document.getElementById('kb-count-' + c);
      const body = document.getElementById('kb-body-' + c);
      const colEl = kbBoard.querySelector('[data-kb-col="' + c + '"]');
      if (cnt) cnt.textContent = st.counts[c];
      if (body) body.innerHTML = st.cols[c];
      if (colEl) colEl.classList.toggle('is-target', c === st.targetCol);
    }
  }
  if (kbBoard) {
    renderKanban(kbIdx);
    if (!REDUCED_MOTION) {
      setInterval(() => {
        if (document.visibilityState !== 'visible') return;
        kbIdx = (kbIdx + 1) % kbStates.length;
        renderKanban(kbIdx);
      }, 3200);
    }
  }

  /* ============================================================================
   * 3. TOGGLE INTERATIVO "PAUSAR IA (1 CLIQUE)"
   * ========================================================================== */
  const pauseBtn = document.getElementById('pause-ia-btn');
  const pauseLabel = document.getElementById('pause-btn-label');
  const inboxPill = document.getElementById('inbox-state-pill');
  const inboxDot = document.getElementById('inbox-state-dot');
  const inboxText = document.getElementById('inbox-state-text');
  const inboxDesc = document.getElementById('inbox-state-desc');
  let isPaused = true;
  let userClickedPause = false;

  function updatePauseUI(paused) {
    isPaused = paused;
    if (!pauseBtn) return;
    pauseBtn.classList.toggle('ai-running', !paused);
    pauseBtn.setAttribute('aria-pressed', String(paused));
    inboxPill.classList.toggle('ai-running', !paused);
    inboxDot.classList.toggle('orange', paused);
    if (paused) {
      pauseLabel.textContent = 'Pausar IA (1 clique)';
      inboxText.textContent = 'PAUSA ATIVA · VOCÊ ASSUMIU';
      inboxDesc.textContent = 'Um clique pausa a IA e você entra no mesmo WhatsApp com o histórico inteiro aberto.';
    } else {
      pauseLabel.textContent = 'IA ativa · Pausar em 1 clique';
      inboxText.textContent = 'IA ATIVA · RESPONDENDO AGORA';
      inboxDesc.textContent = 'Qualificando orçamento e mantendo a memória do cliente em tempo real.';
    }
  }

  if (pauseBtn) {
    pauseBtn.addEventListener('click', () => {
      userClickedPause = true;
      updatePauseUI(!isPaused);
      if (window.ALMTracking) {
        window.ALMTracking.trackControlEvent('pause_toggle', isPaused ? 'paused_human' : 'ai_running');
      }
    });
    if (!REDUCED_MOTION) {
      setInterval(() => {
        if (!userClickedPause && document.visibilityState === 'visible') updatePauseUI(!isPaused);
      }, 4200);
    }
  }

  /* ============================================================================
   * 4. MODAL PLAYER DE DEMONSTRAÇÃO (PRONTO PARA VÍDEO DE 1 MIN DO LUISINHO)
   * ========================================================================== */
  const videoModal = document.getElementById('video-demo-modal');
  const openVideoBtn = document.getElementById('open-video-demo-btn');
  const closeVideoBtn = document.getElementById('close-video-demo-btn');
  const videoModalStage = document.getElementById('video-modal-stage');
  const videoModalCta = document.getElementById('video-modal-cta');
  let mountedVideoEl = null;

  function openVideoModal() {
    if (!videoModal) return;
    videoModal.hidden = false;
    videoModal.classList.add('is-open');
    document.body.style.overflow = 'hidden';

    if (LP_CONFIG.demoVideoUrl && !mountedVideoEl && videoModalStage) {
      const video = document.createElement('video');
      video.src = LP_CONFIG.demoVideoUrl;
      if (LP_CONFIG.demoVideoPoster) video.poster = LP_CONFIG.demoVideoPoster;
      video.controls = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.addEventListener('play', () => {
        if (window.ALMTracking) window.ALMTracking.trackControlEvent('video_play', 'demo_1min');
      });
      video.addEventListener('ended', () => {
        if (window.ALMTracking) window.ALMTracking.trackControlEvent('video_complete', 'demo_1min');
      });
      videoModalStage.innerHTML = '';
      videoModalStage.appendChild(video);
      mountedVideoEl = video;
      video.play().catch(() => {});
    } else if (mountedVideoEl) {
      mountedVideoEl.play().catch(() => {});
    }

    if (window.ALMTracking) {
      window.ALMTracking.trackVideoOpen();
    }
  }

  function closeVideoModal() {
    if (!videoModal) return;
    videoModal.classList.remove('is-open');
    videoModal.hidden = true;
    document.body.style.overflow = '';
    if (mountedVideoEl) {
      try { mountedVideoEl.pause(); } catch {}
    }
  }

  if (openVideoBtn) openVideoBtn.addEventListener('click', openVideoModal);
  if (closeVideoBtn) closeVideoBtn.addEventListener('click', closeVideoModal);
  if (videoModalCta) videoModalCta.addEventListener('click', closeVideoModal);
  if (videoModal) {
    videoModal.addEventListener('click', (e) => {
      if (e.target === videoModal) closeVideoModal();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && videoModal && videoModal.classList.contains('is-open')) {
      closeVideoModal();
    }
  });

  /* ============================================================================
   * 5. REVEAL SUAVE DE SEÇÕES
   * ========================================================================== */
  const reveals = document.querySelectorAll('.reveal');
  if (!REDUCED_MOTION && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  /* ============================================================================
   * 6. FAQ ACORDEÃO INTERATIVO
   * ========================================================================== */
  const faqItems = document.querySelectorAll('#faq-accordion .faq-item');
  faqItems.forEach((item, idx) => {
    const btn = item.querySelector('.faq-trigger');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const wasOpen = item.classList.contains('open');
      faqItems.forEach((other) => {
        other.classList.remove('open');
        const ob = other.querySelector('.faq-trigger');
        if (ob) ob.setAttribute('aria-expanded', 'false');
      });
      if (!wasOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        const faqId = item.getAttribute('data-faq-id') || ('faq_' + (idx + 1));
        if (window.ALMTracking) window.ALMTracking.trackFaqOpen(faqId);
      }
    });
  });

  /* ============================================================================
   * 7. TRACKING UNIFICADO: META PIXEL (4396005223955499) + CAPI (/api/meta-capi)
   *    + MINI CLARITY PRÓPRIO (/api/track) + NOVA GRADE DE PLANOS + UTMs 90D
   * ========================================================================== */
  (function initTrackingAndPricing() {
    const ATTR_FIRST_KEY = 'alm_attr_first_v1';
    const ATTR_LAST_KEY = 'alm_attr_last_v1';
    const ATTR_TTL_MS = 90 * 24 * 60 * 60 * 1000;
    const SESSION_KEY = 'alm_lp_sid_v1';
    const ALLOWLIST_PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'plan', 'cycle'];

    const PLAN_CATALOG = {
      essencial: {
        id: 'alm_ai_essencial',
        name: 'ALM AI Essencial',
        prices: { monthly: 97, quarterly: 247, annual: 797 }
      },
      pro: {
        id: 'alm_ai_pro',
        name: 'ALM AI Pro',
        prices: { monthly: 197, quarterly: 497, annual: 1597 }
      },
      escala: {
        id: 'alm_ai_escala',
        name: 'ALM AI Escala',
        prices: { monthly: 397, quarterly: 997, annual: 3197 }
      }
    };

    const firedFaq = new Set();
    const firedScroll = new Set();
    const firedTime = new Set();
    let firedViewContent = false;
    let currentCycle = 'monthly';
    let engagedSeconds = 0;
    let lastHeartbeatSentAt = 0;
    let maxScrollPct = 0;
    let exitFlushed = false;

    function genId() {
      if (window.crypto && typeof window.crypto.randomUUID === 'function') {
        return window.crypto.randomUUID();
      }
      return 'alm_' + Date.now() + '_' + Math.random().toString(36).slice(2, 12);
    }

    function readCookie(name) {
      try {
        const match = document.cookie.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]*)'));
        return match ? decodeURIComponent(match[1]).trim() : '';
      } catch {
        return '';
      }
    }

    function writeCookie(name, value, days) {
      try {
        const maxAge = days * 24 * 60 * 60;
        document.cookie = name + '=' + encodeURIComponent(value) + '; max-age=' + maxAge + '; path=/; SameSite=Lax';
      } catch {}
    }

    function safeStorageGet(key) {
      try {
        const raw = window.localStorage.getItem(key);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.expiresAt || Date.now() > parsed.expiresAt) {
          window.localStorage.removeItem(key);
          return null;
        }
        return parsed.data || null;
      } catch {
        return null;
      }
    }

    function safeStorageSet(key, data) {
      try {
        window.localStorage.setItem(key, JSON.stringify({ expiresAt: Date.now() + ATTR_TTL_MS, data: data }));
      } catch {}
    }

    let sessionId = '';
    try {
      sessionId = window.sessionStorage.getItem(SESSION_KEY) || '';
      if (!sessionId) {
        sessionId = genId();
        window.sessionStorage.setItem(SESSION_KEY, sessionId);
      }
    } catch {
      sessionId = genId();
    }

    function captureAttribution() {
      const urlParams = new URLSearchParams(window.location.search);
      const fresh = {};
      ALLOWLIST_PARAMS.forEach((k) => {
        const v = urlParams.get(k);
        if (v && v.trim()) fresh[k] = v.trim().slice(0, 120);
      });

      if (fresh.fbclid && !readCookie('_fbc')) {
        const synthesizedFbc = 'fb.1.' + Date.now() + '.' + fresh.fbclid;
        writeCookie('_fbc', synthesizedFbc, 90);
      }

      if (Object.keys(fresh).length > 0) {
        if (!safeStorageGet(ATTR_FIRST_KEY)) {
          safeStorageSet(ATTR_FIRST_KEY, fresh);
        }
        const prevLast = safeStorageGet(ATTR_LAST_KEY) || {};
        safeStorageSet(ATTR_LAST_KEY, Object.assign({}, prevLast, fresh));
      }
    }

    function getAttribution() {
      const first = safeStorageGet(ATTR_FIRST_KEY) || {};
      const last = safeStorageGet(ATTR_LAST_KEY) || {};
      return Object.assign({}, first, last);
    }

    function detectDeviceInfo() {
      const ua = navigator.userAgent || '';
      const w = window.innerWidth || 0;
      const h = window.innerHeight || 0;
      let deviceType = 'desktop';
      if (/Mobi|Android|iPhone|iPod/i.test(ua) || w <= 720) deviceType = 'mobile';
      else if (/iPad|Tablet/i.test(ua) || w <= 1024) deviceType = 'tablet';

      let osName = 'Outro';
      if (/iPhone|iPad|iPod/i.test(ua)) osName = 'iOS';
      else if (/Android/i.test(ua)) osName = 'Android';
      else if (/Windows/i.test(ua)) osName = 'Windows';
      else if (/Mac OS X/i.test(ua)) osName = 'macOS';
      else if (/Linux/i.test(ua)) osName = 'Linux';

      let browserName = 'Outro';
      if (/Instagram/i.test(ua)) browserName = 'Instagram In-App';
      else if (/FBAN|FBAV/i.test(ua)) browserName = 'Facebook In-App';
      else if (/Edg/i.test(ua)) browserName = 'Edge';
      else if (/Chrome|CriOS/i.test(ua)) browserName = 'Chrome';
      else if (/Safari/i.test(ua)) browserName = 'Safari';
      else if (/Firefox/i.test(ua)) browserName = 'Firefox';

      let refHost = '';
      try {
        if (document.referrer) refHost = new URL(document.referrer).hostname.slice(0, 120);
      } catch {}

      return {
        device_type: deviceType,
        os_name: osName,
        browser_name: browserName,
        viewport_w: w,
        viewport_h: h,
        landing_path: (window.location.pathname || '/').slice(0, 120),
        referrer_host: refHost
      };
    }

    const deviceInfo = detectDeviceInfo();

    function sendControlTrack(eventType, extra, useBeacon) {
      const attr = getAttribution();
      const payload = Object.assign({
        session_id: sessionId,
        event_type: eventType,
        engaged_seconds: engagedSeconds,
        max_scroll_pct: maxScrollPct,
        utm_source: attr.utm_source || '',
        utm_medium: attr.utm_medium || '',
        utm_campaign: attr.utm_campaign || '',
        utm_content: attr.utm_content || '',
        utm_term: attr.utm_term || '',
        fbclid: attr.fbclid || ''
      }, deviceInfo, extra || {});

      const body = JSON.stringify(payload);
      if (useBeacon && navigator.sendBeacon) {
        try {
          const blob = new Blob([body], { type: 'application/json' });
          if (navigator.sendBeacon('/api/track', blob)) return;
        } catch {}
      }
      try {
        fetch('/api/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: body,
          keepalive: true
        }).catch(() => {});
      } catch {}
    }

    function sendCapi(eventName, eventId, customData, useBeacon) {
      const fbp = readCookie('_fbp');
      const fbc = readCookie('_fbc');
      const attr = getAttribution();
      const mergedCustom = Object.assign({}, customData || {});
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach((k) => {
        if (attr[k] && !mergedCustom[k]) mergedCustom[k] = attr[k];
      });

      const payload = {
        event_name: eventName,
        event_id: eventId,
        event_source_url: window.location.href,
        alm_sid: sessionId,
        custom_data: mergedCustom
      };
      if (fbp) payload.fbp = fbp;
      if (fbc) payload.fbc = fbc;

      const body = JSON.stringify(payload);
      if (useBeacon && navigator.sendBeacon) {
        try {
          const blob = new Blob([body], { type: 'application/json' });
          if (navigator.sendBeacon('/api/meta-capi', blob)) return;
        } catch {}
      }
      try {
        fetch('/api/meta-capi', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: body,
          keepalive: true
        }).catch(() => {});
      } catch {}
    }

    function sendDualMetaEvent(eventName, customData, isStandard, useBeacon) {
      const eventId = genId();
      if (typeof window.fbq === 'function') {
        try {
          window.fbq(isStandard ? 'track' : 'trackCustom', eventName, customData || {}, { eventID: eventId });
        } catch {}
      }
      sendCapi(eventName, eventId, customData, !!useBeacon);
      return eventId;
    }

    function sendPixelCustom(eventName, customData) {
      if (typeof window.fbq === 'function') {
        try { window.fbq('trackCustom', eventName, customData || {}); } catch {}
      }
      if (typeof window.gtag === 'function') {
        try { window.gtag('event', eventName, customData || {}); } catch {}
      }
      if (typeof window.clarity === 'function') {
        try { window.clarity('event', eventName); } catch {}
      }
    }

    function buildCheckoutUrl(planKey, cycleKey) {
      try {
        const url = new URL(CHECKOUT_BASE);
        url.searchParams.set('plan', planKey);
        url.searchParams.set('cycle', cycleKey);
        const attr = getAttribution();
        ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'].forEach((k) => {
          if (attr[k]) url.searchParams.set(k, attr[k]);
        });
        const fbp = readCookie('_fbp');
        const fbc = readCookie('_fbc');
        if (fbp) url.searchParams.set('fbp', fbp);
        if (fbc) url.searchParams.set('fbc', fbc);
        if (sessionId) url.searchParams.set('alm_sid', sessionId);
        return url.toString();
      } catch {
        return CHECKOUT_BASE + '?plan=' + encodeURIComponent(planKey) + '&cycle=' + encodeURIComponent(cycleKey);
      }
    }

    function refreshAllCheckoutLinks(cycle) {
      document.querySelectorAll('[data-checkout-link]').forEach((link) => {
        const plan = link.getAttribute('data-plan-key') || 'essencial';
        link.setAttribute('data-cycle', cycle);
        link.setAttribute('href', buildCheckoutUrl(plan, cycle));
      });
    }

    captureAttribution();

    // Carregamento opcional de GA4 / Clarity caso o usuário também preencha no futuro
    (function loadOptionalAnalytics() {
      const cfg = window.ALM_ANALYTICS_CONFIG || {};
      if (cfg.ga4MeasurementId) {
        window.dataLayer = window.dataLayer || [];
        window.gtag = function () { window.dataLayer.push(arguments); };
        window.gtag('js', new Date());
        window.gtag('config', cfg.ga4MeasurementId, { send_page_view: true });
        const gs = document.createElement('script');
        gs.async = true;
        gs.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(cfg.ga4MeasurementId);
        document.head.appendChild(gs);
      }
      if (cfg.clarityProjectId) {
        (function (c, l, a, r, i, t, y) {
          c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
          t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
          y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
        })(window, document, 'clarity', 'script', cfg.clarityProjectId);
      }
    })();

    // Seletor de ciclo dos planos (Mensal / Trimestral / Anual)
    const billingBtns = document.querySelectorAll('.billing-btn');
    const plansGridEl = document.querySelector('.plans-grid');
    const periodMap = { monthly: '/mês', quarterly: '/trimestre', annual: '/ano' };
    const subnoteMap = {
      essencial: {
        monthly: 'Trim. R$ 247 (R$ 82/mês) · Anual R$ 797 (R$ 66/mês)',
        quarterly: 'Equivalente a R$ 82/mês · economize ~15%',
        annual: 'Equivalente a R$ 66/mês · economize ~32%'
      },
      pro: {
        monthly: 'Trim. R$ 497 (R$ 165/mês) · Anual R$ 1.597 (R$ 133/mês)',
        quarterly: 'Equivalente a R$ 165/mês · economize ~16%',
        annual: 'Equivalente a R$ 133/mês · economize ~32%'
      },
      escala: {
        monthly: 'Trim. R$ 997 (R$ 332/mês) · Anual R$ 3.197 (R$ 266/mês)',
        quarterly: 'Equivalente a R$ 332/mês · economize ~16%',
        annual: 'Equivalente a R$ 266/mês · economize ~33%'
      }
    };

    function applyBillingCycle(cycle, isUserClick) {
      if (!periodMap[cycle]) return;
      currentCycle = cycle;
      billingBtns.forEach((b) => {
        const active = b.getAttribute('data-cycle') === cycle;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      if (plansGridEl) plansGridEl.setAttribute('data-active-cycle', cycle);

      document.querySelectorAll('.plan-amount').forEach((amt) => {
        const plan = amt.getAttribute('data-plan');
        const nextPrice = amt.getAttribute('data-' + cycle);
        if (isUserClick) {
          amt.style.opacity = '0.35';
          setTimeout(() => {
            amt.textContent = nextPrice;
            amt.style.opacity = '1';
          }, 110);
        } else {
          amt.textContent = nextPrice;
        }
        const per = document.querySelector('[data-period-for="' + plan + '"]');
        const sub = document.querySelector('[data-subnote-for="' + plan + '"]');
        if (per) per.textContent = periodMap[cycle];
        if (sub && subnoteMap[plan]) sub.textContent = subnoteMap[plan][cycle];
      });

      refreshAllCheckoutLinks(cycle);
      if (isUserClick) {
        sendPixelCustom('CycleSelect', { cycle: cycle });
        sendControlTrack('cycle_select', { label: 'cycle_' + cycle, billing_cycle: cycle }, false);
      }
    }

    billingBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        applyBillingCycle(btn.getAttribute('data-cycle'), true);
      });
    });

    const initialAttr = getAttribution();
    if (initialAttr.cycle && periodMap[initialAttr.cycle]) {
      applyBillingCycle(initialAttr.cycle, false);
    } else {
      refreshAllCheckoutLinks(currentCycle);
    }

    // 1) PageView (Pixel + CAPI + Mini Clarity)
    sendDualMetaEvent('PageView', {
      content_name: 'ALM AI LP V6',
      content_category: 'saas'
    }, true, false);
    sendControlTrack('pageview', { label: 'lp_v6_open' }, false);

    // 2) ViewContent quando #planos entra em foco (mobile-safe threshold 0.25)
    const plansEl = document.getElementById('planos');
    if (plansEl && 'IntersectionObserver' in window) {
      let viewTimer = null;
      const plansObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (firedViewContent) return;
          if (entry.isIntersecting && entry.intersectionRatio >= 0.25) {
            if (!viewTimer) {
              viewTimer = setTimeout(() => {
                if (firedViewContent) return;
                firedViewContent = true;
                const vcData = {
                  content_name: 'Planos ALM AI V6',
                  content_category: 'saas_plan',
                  content_type: 'product',
                  content_ids: ['alm_ai_essencial', 'alm_ai_pro', 'alm_ai_escala']
                };
                sendDualMetaEvent('ViewContent', vcData, true, false);
                sendControlTrack('view_plans', { label: 'section_planos', billing_cycle: currentCycle }, false);
                plansObserver.disconnect();
              }, 800);
            }
          } else if (viewTimer) {
            clearTimeout(viewTimer);
            viewTimer = null;
          }
        });
      }, { threshold: [0.25] });
      plansObserver.observe(plansEl);
    }

    // 3) Cliques nos CTAs de Checkout (Planos)
    document.querySelectorAll('[data-signup-cta]').forEach((cta) => {
      const planKey = cta.getAttribute('data-plan-key') || 'essencial';
      const ctaLocation = cta.getAttribute('data-cta-location') || 'plan_card';
      const refresh = () => {
        cta.setAttribute('href', buildCheckoutUrl(planKey, currentCycle));
      };
      cta.addEventListener('pointerdown', refresh, { passive: true });
      cta.addEventListener('touchstart', refresh, { passive: true });
      cta.addEventListener('click', () => {
        refresh();
        const planInfo = PLAN_CATALOG[planKey] || PLAN_CATALOG.essencial;
        const price = planInfo.prices[currentCycle] || planInfo.prices.monthly;
        const signupData = {
          plan: planKey,
          cycle: currentCycle,
          content_name: planInfo.name,
          content_ids: [planInfo.id],
          content_type: 'product',
          content_category: 'saas_subscription',
          plan_monthly_price: price,
          cta_location: ctaLocation
        };
        sendDualMetaEvent('SignupStart', signupData, false, true);
        sendControlTrack('checkout_click', {
          label: ctaLocation + '_' + currentCycle,
          plan_code: planKey,
          billing_cycle: currentCycle,
          target_url: cta.getAttribute('href') || ''
        }, true);
      });
    });

    // 4) Tempo real de permanência (heartbeat a cada 10s ativo + pagehide/visibilitychange)
    const TIME_MILESTONES = [15, 30, 60, 120];
    setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      engagedSeconds += 1;
      TIME_MILESTONES.forEach((sec) => {
        if (engagedSeconds >= sec && !firedTime.has(sec)) {
          firedTime.add(sec);
          sendPixelCustom('TimeOnPage', { seconds: sec });
        }
      });
      if (engagedSeconds - lastHeartbeatSentAt >= 10) {
        lastHeartbeatSentAt = engagedSeconds;
        sendControlTrack('heartbeat', { label: 'engaged_' + engagedSeconds + 's' }, false);
      }
    }, 1000);

    // 5) Profundidade de scroll (25%, 50%, 75%, 100%)
    const SCROLL_MILESTONES = [25, 50, 75, 100];
    function checkScrollDepth() {
      const docH = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      const pct = Math.min(100, Math.round((window.scrollY / docH) * 100));
      if (pct > maxScrollPct) maxScrollPct = pct;
      SCROLL_MILESTONES.forEach((m) => {
        if (pct >= m && !firedScroll.has(m)) {
          firedScroll.add(m);
          sendPixelCustom('ScrollDepth', { percent: m });
          sendControlTrack('scroll', { label: 'scroll_' + m, scroll_pct: m }, false);
        }
      });
    }
    window.addEventListener('scroll', checkScrollDepth, { passive: true });

    // 6) Rastreamento de cliques gerais em CTAs e botões da LP
    document.addEventListener('click', (ev) => {
      const target = ev.target && ev.target.closest ? ev.target.closest('a, button') : null;
      if (!target || target.hasAttribute('data-signup-cta') || target.classList.contains('billing-btn') || target.classList.contains('faq-trigger') || target.id === 'pause-ia-btn' || target.id === 'open-video-demo-btn' || target.id === 'close-video-demo-btn' || target.classList.contains('gc-step-dot')) return;
      const label = (target.getAttribute('data-track-label') || target.getAttribute('data-cta') || target.id || target.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 64);
      const href = target.tagName === 'A' ? (target.getAttribute('href') || '').slice(0, 140) : '';
      if (!label) return;
      sendPixelCustom('ButtonClick', { button_label: label, button_target: href || 'ui_action' });
      sendControlTrack('cta_click', { label: label, target_url: href }, false);
    }, { passive: true });

    // 7) Flush final na saída (visibilitychange + pagehide)
    function flushExit() {
      if (exitFlushed) return;
      exitFlushed = true;
      sendControlTrack('page_exit', { label: 'exit_' + engagedSeconds + 's_' + maxScrollPct + 'pct' }, true);
    }
    window.addEventListener('pagehide', flushExit);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        sendControlTrack('heartbeat', { label: 'hidden_' + engagedSeconds + 's' }, true);
      }
    });

    window.ALMTracking = {
      trackFaqOpen: function (faqId) {
        if (!faqId || firedFaq.has(faqId)) return;
        firedFaq.add(faqId);
        sendPixelCustom('FAQOpen', { faq_id: faqId });
        sendControlTrack('faq_open', { label: faqId }, false);
      },
      trackVideoOpen: function () {
        sendPixelCustom('VideoDemoOpen', { video: 'demo_1min' });
        sendControlTrack('video_open', { label: 'demo_1min' }, false);
      },
      trackControlEvent: function (type, label) {
        sendControlTrack(type, { label: label || type }, false);
      }
    };
  })();
})();
