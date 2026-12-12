(function () {
  'use strict';

  document.documentElement.classList.add('js-ready');

  const LP_CONFIG = window.ALM_LP_CONFIG || {};
  const CHECKOUT_BASE = LP_CONFIG.checkoutBaseUrl || 'https://almai.hubalmeida.com.br/checkout';
  const REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ============================================================================
   * 1. HERO PUSH REAL COMPACTO (4 NOTIFICAÇÕES REAIS · COPY V7.5 + SVGs MIGUEL)
   * ========================================================================== */
  const heroPushEvents = [
    {
      id: 'pix',
      iconClass: 'ev-pix',
      progressColor: '#00D1B2',
      header: 'Banco · agora',
      title: 'Pix recebido: R$ 380,00',
      detail: 'Lucas Ribeiro · fechado pela ALM AI',
      iconSvg:
        '<svg width="24" height="24" viewBox="0 0 24 24" fill="none">' +
          '<path d="M12 3.2L15.6 6.8L12 10.4L8.4 6.8L12 3.2Z" stroke="#00D1B2" stroke-width="1.8" stroke-linejoin="round"/>' +
          '<path d="M12 13.6L15.6 17.2L12 20.8L8.4 17.2L12 13.6Z" stroke="#00D1B2" stroke-width="1.8" stroke-linejoin="round"/>' +
          '<path d="M6.8 8.4L10.4 12L6.8 15.6L3.2 12L6.8 8.4Z" fill="#00D1B2"/>' +
          '<path d="M17.2 8.4L20.8 12L17.2 15.6L13.6 12L17.2 8.4Z" fill="#00D1B2"/>' +
        '</svg>',
      rightHtml: '<span class="push-pill-pix">+ R$ 380,00</span>'
    },
    {
      id: 'calendar',
      iconClass: 'ev-cal',
      progressColor: '#1F4FD8',
      header: 'Google Agenda · 1m',
      title: 'Horário confirmado · Qui 14h30',
      detail: 'Carla Mendes · agendado no WhatsApp',
      iconSvg:
        '<svg width="40" height="40" viewBox="0 0 40 40" fill="none">' +
          '<rect width="40" height="11" fill="#1F4FD8"/>' +
          '<text x="20" y="27" text-anchor="middle" fill="#111111" font-family="Archivo, sans-serif" font-weight="800" font-size="14">18</text>' +
          '<rect x="0" y="36" width="10" height="4" fill="#4285F4"/>' +
          '<rect x="10" y="36" width="10" height="4" fill="#34A853"/>' +
          '<rect x="20" y="36" width="10" height="4" fill="#FBBC05"/>' +
          '<rect x="30" y="36" width="10" height="4" fill="#EA4335"/>' +
        '</svg>',
      rightHtml:
        '<span class="push-check-circle" aria-hidden="true">' +
          '<svg width="14" height="14" viewBox="0 0 16 16" fill="none">' +
            '<path class="push-check-path" d="M3 8.5L6.5 12L13 4.5" stroke="#34D399" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
          '</svg>' +
        '</span>'
    },
    {
      id: 'whatsapp',
      iconClass: 'ev-wpp',
      progressColor: '#25D366',
      header: 'WhatsApp · 2m',
      title: 'Foto lida e respondida em 4s',
      detail: 'Ana Paula · valor e opções enviados',
      iconSvg:
        '<svg width="24" height="24" viewBox="0 0 24 24" fill="none">' +
          '<path d="M12 3C7.03 3 3 6.84 3 11.58C3 13.28 3.53 14.87 4.44 16.2L3.5 20.5L8 19.56C9.22 20.14 10.58 20.46 12 20.46C16.97 20.46 21 16.62 21 11.88C21 7.14 16.97 3 12 3Z" fill="#FFFFFF"/>' +
          '<rect x="8" y="8.6" width="8" height="6.2" rx="1.2" stroke="#16A34A" stroke-width="1.4"/>' +
          '<circle cx="10.2" cy="10.8" r="0.8" fill="#16A34A"/>' +
          '<path d="M8.8 14L11 11.8L12.7 13.3L14 12.2L15.4 14" stroke="#16A34A" stroke-width="1.2" stroke-linecap="round"/>' +
        '</svg>',
      rightHtml:
        '<span class="push-wpp-right">' +
          '<span class="push-wpp-ticks" aria-hidden="true">' +
            '<svg class="tick-1" width="13" height="10" viewBox="0 0 14 10" fill="none"><path d="M1.5 5.2L4.8 8.5L12 1.5" stroke="#38BDF8" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
            '<svg class="tick-2" width="13" height="10" viewBox="0 0 14 10" fill="none"><path d="M1.5 5.2L4.8 8.5L12 1.5" stroke="#38BDF8" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          '</span>' +
          '<span class="push-wpp-sec">4s</span>' +
        '</span>'
    },
    {
      id: 'followup',
      iconClass: 'ev-hub',
      progressColor: '#F26A1B',
      header: 'ALM AI · 48h',
      title: 'Pix recuperado: R$ 620,00',
      detail: 'Rafael Torres · retomada automática',
      iconSvg:
        '<svg width="24" height="24" viewBox="0 0 112 112" fill="none">' +
          '<g transform="translate(6 6)">' +
            '<path d="M8 94 43 18h14L22 94zM40 94 66 40l30 54H77L64 70 51 94z" fill="#EFE6D2"/>' +
            '<path d="m50 80 13-26 13 26z" fill="#F26A1B"/>' +
          '</g>' +
        '</svg>',
      rightHtml: '<span class="push-pill-hub">+ R$ 620,00 <span class="hub-arrow">↗</span></span>'
    }
  ];

  const heroSectionEl = document.getElementById('hero-section');
  const pushBannerEl = document.getElementById('hero-push-banner');
  const pushIconEl = document.getElementById('hero-push-icon');
  const pushHeaderEl = document.getElementById('hero-push-header');
  const pushTitleEl = document.getElementById('hero-push-title');
  const pushDetailEl = document.getElementById('hero-push-detail');
  const pushRightEl = document.getElementById('hero-push-right');
  const pushProgressEl = document.getElementById('hero-push-progress');
  const pushDots = document.querySelectorAll('#hero-push-dots .push-dot');

  let currentPushIdx = 0;
  let pushTimer = null;
  let heroInView = true;

  function renderPush(idx, animate) {
    if (!pushBannerEl) return;
    const ev = heroPushEvents[idx] || heroPushEvents[0];
    pushIconEl.className = 'push-icon-slot ' + ev.iconClass;
    pushIconEl.innerHTML = ev.iconSvg;
    pushHeaderEl.textContent = ev.header;
    pushTitleEl.textContent = ev.title;
    pushDetailEl.textContent = ev.detail;
    pushRightEl.innerHTML = ev.rightHtml;
    pushProgressEl.style.background = ev.progressColor;

    pushDots.forEach((dot, i) => {
      const active = i === idx;
      dot.classList.toggle('active', active);
      dot.setAttribute('aria-selected', String(active));
    });

    if (animate && !REDUCED_MOTION) {
      pushBannerEl.classList.remove('is-leaving', 'is-entering');
      pushProgressEl.classList.remove('running');
      void pushBannerEl.offsetWidth;
      pushBannerEl.classList.add('is-entering');
      pushProgressEl.classList.add('running');
    } else {
      pushBannerEl.classList.remove('is-leaving', 'is-entering');
      pushProgressEl.classList.remove('running');
      pushProgressEl.style.transform = 'scaleX(1)';
    }
  }

  function startPushLoop() {
    if (REDUCED_MOTION || !pushBannerEl) return;
    if (pushTimer) clearInterval(pushTimer);
    pushTimer = setInterval(() => {
      if (document.visibilityState !== 'visible' || !heroInView) return;
      currentPushIdx = (currentPushIdx + 1) % heroPushEvents.length;
      renderPush(currentPushIdx, true);
    }, 3500);
  }

  if (pushBannerEl) {
    renderPush(0, !REDUCED_MOTION);
    startPushLoop();
    pushDots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const next = parseInt(dot.getAttribute('data-push-idx'), 10) || 0;
        currentPushIdx = next;
        renderPush(currentPushIdx, true);
        startPushLoop();
        if (window.ALMTracking) {
          window.ALMTracking.trackControlEvent('hero_push_select', heroPushEvents[next].id);
        }
      });
    });

    if ('IntersectionObserver' in window && heroSectionEl) {
      const heroIO = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          heroInView = entry.isIntersecting;
        });
      }, { threshold: 0.1 });
      heroIO.observe(heroSectionEl);
    }
  }

  /* ============================================================================
   * 2. BLOCO 2 · SWITCH COMPARATIVO MOBILE ("SEM ALM AI" vs "COM ALM AI")
   * ========================================================================== */
  const compareWrap = document.getElementById('compare-mobile-wrap');
  const compareBtns = document.querySelectorAll('[data-compare-mode]');
  const comparePhotoLabel = document.getElementById('compare-photo-label');
  const comparePhotoDot = document.getElementById('compare-photo-dot');

  function setCompareMode(mode, isUserClick) {
    if (!compareWrap) return;
    const nextMode = mode === 'sem' ? 'sem' : 'com';
    compareWrap.setAttribute('data-mode', nextMode);
    compareBtns.forEach((btn) => {
      const active = btn.getAttribute('data-compare-mode') === nextMode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    if (comparePhotoLabel) {
      comparePhotoLabel.textContent = nextMode === 'sem'
        ? 'SEM ALM AI · 21H40'
        : 'COM ALM AI';
    }
    if (comparePhotoDot) {
      comparePhotoDot.classList.toggle('orange', nextMode === 'sem');
    }
    if (isUserClick && window.ALMTracking) {
      window.ALMTracking.trackCompareToggle(nextMode);
    }
  }

  compareBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      setCompareMode(btn.getAttribute('data-compare-mode'), true);
    });
  });

  /* ============================================================================
   * 3. BLOCO 3 · PALCO DE 5 ABAS + 5 MINI-SIMULAÇÕES INTERATIVAS DE WHATSAPP
   * ========================================================================== */
  const tabMeta = [
    { key: 'chat_foto', label: 'Chat & Foto' },
    { key: 'agenda', label: 'Agenda' },
    { key: 'kanban', label: 'Kanban' },
    { key: 'followup', label: 'Follow-up' },
    { key: 'simulador_pausa', label: 'Simulador & Pausa' }
  ];

  const tabBtns = document.querySelectorAll('#showcase-tabs .tab-pill');
  const tabPanels = document.querySelectorAll('#showcase-stage .tab-panel');
  const stageCounterEl = document.getElementById('stage-counter');
  const stagePrevBtn = document.getElementById('stage-prev-btn');
  const stageNextBtn = document.getElementById('stage-next-btn');
  const showcaseStageEl = document.getElementById('showcase-stage');
  const tabsBarEl = document.getElementById('showcase-tabs');
  const tabsWrapEl = document.getElementById('showcase-tabs-wrap');

  let activeTabIdx = 0;

  function centerTabButton(btn) {
    if (!tabsBarEl || !btn) return;
    try {
      const targetLeft = Math.max(0, btn.offsetLeft - (tabsBarEl.clientWidth - btn.offsetWidth) / 2);
      tabsBarEl.scrollTo({
        left: targetLeft,
        behavior: REDUCED_MOTION ? 'auto' : 'smooth'
      });
    } catch {}
  }

  function activateTab(idx, isUserAction) {
    const safeIdx = ((idx % tabMeta.length) + tabMeta.length) % tabMeta.length;
    activeTabIdx = safeIdx;
    tabBtns.forEach((btn, i) => {
      const active = i === safeIdx;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
      if (active && isUserAction) {
        centerTabButton(btn);
      }
    });
    tabPanels.forEach((panel, i) => {
      const active = i === safeIdx;
      panel.classList.toggle('active', active);
      panel.hidden = !active;
    });
    if (stageCounterEl) {
      stageCounterEl.textContent = (safeIdx + 1) + ' / ' + tabMeta.length + ' · ' + tabMeta[safeIdx].label;
    }
    if (isUserAction && window.ALMTracking) {
      window.ALMTracking.trackTabSelect(tabMeta[safeIdx].key);
    }
  }

  // Sincroniza estado inicial hidden/active dos painéis
  tabPanels.forEach((panel, i) => {
    panel.hidden = i !== activeTabIdx;
  });

  if (tabsBarEl) {
    tabsBarEl.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('.tab-pill') : null;
      if (!btn) return;
      const idx = parseInt(btn.getAttribute('data-tab-idx'), 10);
      if (!Number.isNaN(idx)) activateTab(idx, true);
    });
  } else {
    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-tab-idx'), 10) || 0;
        activateTab(idx, true);
      });
    });
  }
  if (stagePrevBtn) stagePrevBtn.addEventListener('click', () => activateTab(activeTabIdx - 1, true));
  if (stageNextBtn) stageNextBtn.addEventListener('click', () => activateTab(activeTabIdx + 1, true));

  if (tabsBarEl && tabsWrapEl) {
    const updateTabsMask = () => {
      const atEnd = tabsBarEl.scrollLeft + tabsBarEl.clientWidth >= tabsBarEl.scrollWidth - 8;
      tabsWrapEl.classList.toggle('has-right-fade', !atEnd);
    };
    tabsBarEl.addEventListener('scroll', updateTabsMask, { passive: true });
    window.addEventListener('resize', updateTabsMask, { passive: true });
    updateTabsMask();
  }

  if (showcaseStageEl) {
    let touchStartX = 0;
    let touchStartY = 0;
    let touchStartedOnControl = false;
    showcaseStageEl.addEventListener('touchstart', (e) => {
      if (!e.touches || !e.touches[0]) return;
      touchStartedOnControl = !!(e.target && e.target.closest && e.target.closest('button, a, input, select, textarea'));
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });
    showcaseStageEl.addEventListener('touchend', (e) => {
      if (touchStartedOnControl || !e.changedTouches || !e.changedTouches[0]) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.6) {
        activateTab(dx < 0 ? activeTabIdx + 1 : activeTabIdx - 1, true);
      }
    }, { passive: true });
  }

  if (window.location.hash === '#simulador') {
    activateTab(4, false);
  }

  /* ---- Helpers de Widgets das 5 Mini-Simulações ---- */
  const PIX_DIAMOND_SVG =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="M12 3.2L15.6 6.8L12 10.4L8.4 6.8L12 3.2Z" stroke="#00D1B2" stroke-width="1.9" stroke-linejoin="round"/>' +
      '<path d="M12 13.6L15.6 17.2L12 20.8L8.4 17.2L12 13.6Z" stroke="#00D1B2" stroke-width="1.9" stroke-linejoin="round"/>' +
      '<path d="M6.8 8.4L10.4 12L6.8 15.6L3.2 12L6.8 8.4Z" fill="#00D1B2"/>' +
      '<path d="M17.2 8.4L20.8 12L17.2 15.6L13.6 12L17.2 8.4Z" fill="#00D1B2"/>' +
    '</svg>';

  // Aba 2: Agenda widget
  const agendaSlotsEl = document.getElementById('sim-agenda-slots');
  function renderAgendaWidget(mode) {
    if (!agendaSlotsEl) return;
    if (mode === 'quinta') {
      agendaSlotsEl.innerHTML =
        '<div class="cal-day-box"><strong>QUI · 10h00</strong><span>Ocupado</span></div>' +
        '<div class="cal-day-box stamped"><strong>QUI · 14h30</strong><span class="cal-tag">Google Calendar ✓</span><span>Carla Mendes</span></div>' +
        '<div class="cal-day-box is-free"><strong>QUI · 16h00</strong><span>Livre</span></div>';
    } else if (mode === 'sexta') {
      agendaSlotsEl.innerHTML =
        '<div class="cal-day-box is-free stamped"><strong>SEX · 09h30</strong><span class="cal-tag">Livre ✓</span><span>Manhã</span></div>' +
        '<div class="cal-day-box is-free stamped"><strong>SEX · 11h00</strong><span class="cal-tag">Livre ✓</span><span>Manhã</span></div>' +
        '<div class="cal-day-box"><strong>SEX · 14h00</strong><span>Ocupado</span></div>';
    } else if (mode === 'remarcar') {
      agendaSlotsEl.innerHTML =
        '<div class="cal-day-box stamped"><strong>QUI · 14h30</strong><span class="cal-tag">Remarcação ativa ✓</span><span>1 msg no WhatsApp</span></div>' +
        '<div class="cal-day-box is-free"><strong>SEX · 09h30</strong><span>Backup livre</span></div>' +
        '<div class="cal-day-box is-free"><strong>SEX · 11h00</strong><span>Backup livre</span></div>';
    } else {
      agendaSlotsEl.innerHTML =
        '<div class="cal-day-box"><strong>QUI · 10h00</strong><span>Ocupado</span></div>' +
        '<div class="cal-day-box is-free"><strong>QUI · 14h30</strong><span>Livre · Google</span></div>' +
        '<div class="cal-day-box is-free"><strong>QUI · 16h00</strong><span>Livre · Google</span></div>';
    }
  }

  // Aba 3: Kanban widget
  const kbBoard = document.getElementById('stage-kanban-board');
  const kanbanPresets = {
    initial: {
      counts: ['04', '03', '04'],
      targetCol: 0,
      cols: [
        '<div class="kb-card is-orange"><strong>Lucas R.</strong><span>Pedido #104</span></div>',
        '<div class="kb-card"><strong>Carla M.</strong><span>Qui 14h30</span></div>',
        '<div class="kb-card"><strong>Rafael T.</strong><span>Pix R$ 620</span></div>'
      ]
    },
    orcamento: {
      counts: ['04', '03', '04'],
      targetCol: 0,
      cols: [
        '<div class="kb-card is-orange just-moved"><strong>Lucas R.</strong><span>Proposta enviada</span></div>',
        '<div class="kb-card"><strong>Carla M.</strong><span>Qui 14h30</span></div>',
        '<div class="kb-card"><strong>Rafael T.</strong><span>Pix R$ 620</span></div>'
      ]
    },
    agenda: {
      counts: ['03', '04', '04'],
      targetCol: 1,
      cols: [
        '<div class="kb-card"><strong>Ana P.</strong><span>Catálogo</span></div>',
        '<div class="kb-card is-blue just-moved"><strong>Lucas R.</strong><span>Amanhã 10h</span></div>',
        '<div class="kb-card"><strong>Rafael T.</strong><span>Pix R$ 620</span></div>'
      ]
    },
    fechar: {
      counts: ['03', '03', '05'],
      targetCol: 2,
      cols: [
        '<div class="kb-card"><strong>Ana P.</strong><span>Catálogo</span></div>',
        '<div class="kb-card"><strong>Carla M.</strong><span>Qui 14h30</span></div>',
        '<div class="kb-card is-pix just-moved"><strong>Lucas R.</strong><span>Pix R$ 380 ✓</span></div>'
      ]
    }
  };

  function renderKanbanPreset(key) {
    if (!kbBoard) return;
    const st = kanbanPresets[key] || kanbanPresets.initial;
    for (let c = 0; c < 3; c++) {
      const cnt = document.getElementById('kb-count-' + c);
      const body = document.getElementById('kb-body-' + c);
      const colEl = kbBoard.querySelector('[data-kb-col="' + c + '"]');
      if (cnt) cnt.textContent = st.counts[c];
      if (body) body.innerHTML = st.cols[c];
      if (colEl) colEl.classList.toggle('is-target', c === st.targetCol);
    }
  }

  // Aba 4: Follow-up timeline widget
  const fuTimelineEl = document.getElementById('sim-fu-timeline');
  function renderFollowupTimeline(mode) {
    if (!fuTimelineEl) return;
    if (mode === 'responder') {
      fuTimelineEl.innerHTML =
        '<div class="fu-step">Terça · R$ 620 enviado</div>' +
        '<div class="fu-step">Retomada 48h ✓</div>' +
        '<div class="fu-step done">Pix recuperado ✓</div>';
    } else if (mode === 'sexta') {
      fuTimelineEl.innerHTML =
        '<div class="fu-step">Terça · R$ 620 enviado</div>' +
        '<div class="fu-step">Retomada 48h ✓</div>' +
        '<div class="fu-step active">Nova retomada · Sex 09h00 ✓</div>';
    } else if (mode === 'parcelar') {
      fuTimelineEl.innerHTML =
        '<div class="fu-step">Terça · R$ 620 enviado</div>' +
        '<div class="fu-step done">Lead reaquecido ✓</div>' +
        '<div class="fu-step active">Em fechamento</div>';
    } else {
      fuTimelineEl.innerHTML =
        '<div class="fu-step">Terça · R$ 620 enviado</div>' +
        '<div class="fu-step">48h sem resposta</div>' +
        '<div class="fu-step active">Retomada ALM AI</div>';
    }
  }

  // Aba 5: Toggle Interativo "Pausar IA (1 clique)"
  const pauseBtn = document.getElementById('pause-ia-btn');
  const pauseLabel = document.getElementById('pause-btn-label');
  const inboxPill = document.getElementById('inbox-state-pill');
  const inboxDot = document.getElementById('inbox-state-dot');
  const inboxText = document.getElementById('inbox-state-text');
  const simStatus5 = document.getElementById('sim-status-simulador_pausa');
  let isPaused = false;

  function updatePauseUI(paused) {
    isPaused = Boolean(paused);
    if (!pauseBtn) return;
    pauseBtn.classList.toggle('ai-running', !isPaused);
    pauseBtn.setAttribute('aria-pressed', String(isPaused));
    if (inboxPill) inboxPill.classList.toggle('ai-running', !isPaused);
    if (inboxDot) inboxDot.classList.toggle('orange', isPaused);
    if (pauseLabel) pauseLabel.textContent = isPaused ? 'Reativar IA (1 clique)' : 'Pausar IA (1 clique)';
    if (inboxText) inboxText.textContent = isPaused ? 'VOCÊ ASSUMIU' : 'IA ATIVA';
    if (simStatus5) {
      simStatus5.textContent = isPaused
        ? 'IA pausada nesta conversa · Você assumiu'
        : 'Status: IA ATIVA · teste seguro';
      simStatus5.classList.toggle('is-paused', isPaused);
    }
  }

  if (pauseBtn) {
    updatePauseUI(false);
    pauseBtn.addEventListener('click', () => {
      updatePauseUI(!isPaused);
      if (window.ALMTracking) {
        window.ALMTracking.trackControlEvent('pause_toggle', isPaused ? 'paused_human' : 'ai_running');
      }
    });
  }

  /* ---- Catálogo Completo das 5 Mini-Simulações (Copy exata Dudu V7.5) ---- */
  const simScenarios = {
    chat_foto: {
      defaultStatus: 'WhatsApp · ALM AI online',
      senderLabel: 'ALM AI · Atendimento',
      resetWidget: function () {},
      prompts: {
        cor: {
          label: 'Tem outra cor?',
          userMsg: 'Tem em outra cor? Tipo preto ou off-white?',
          userTime: '21:15',
          aiMsg: 'Temos sim! Além da caramelo, chegou reposição hoje no preto fosco e no off-white, todas com envio imediato. Qual dessas combina mais com o que você tá procurando?',
          aiTime: '21:15',
          stateClass: 'is-green',
          stateText: 'Catálogo consultado · 3 cores em estoque ✓',
          stateRight: 'ESTOQUE'
        },
        prazo: {
          label: 'Qual o prazo?',
          userMsg: 'Se eu fechar hoje, chega em quanto tempo aqui em Campinas?',
          userTime: '21:16',
          aiMsg: 'Para Campinas, fechando hoje a gente posta já no próximo envio pelos Correios e chega em 2 a 3 dias úteis, com código de rastreio aqui no WhatsApp. Se me passar seu CEP, já confirmo o frete certinho pra você.',
          aiTime: '21:16',
          stateClass: 'is-blue',
          stateText: 'Cálculo de entrega via Correios pronto ✓',
          stateRight: '2-3 DIAS'
        },
        pix: {
          label: 'Quero pagar no Pix',
          userMsg: 'Fechou, vou ficar com a caramelo no Pix mesmo!',
          userTime: '21:17',
          aiMsg: 'Perfeito, Ana! Já separei a Tote Caramelo pra você e gerei seu Pix de R$ 380,00 logo aqui embaixo. Assim que o pagamento confirmar, eu mesma já te mando o comprovante e deixo o envio encaminhado.',
          aiTime: '21:17',
          stateClass: 'is-pix',
          stateIcon: PIX_DIAMOND_SVG,
          stateText: 'Pix gerado · R$ 380,00 · Bolsa Tote Caramelo ✓',
          stateRight: 'PIX ATIVO'
        }
      }
    },
    agenda: {
      defaultStatus: 'Google Agenda · ao vivo',
      senderLabel: 'ALM AI · Agendamento',
      resetWidget: function () { renderAgendaWidget('initial'); },
      prompts: {
        quinta: {
          label: 'Quinta às 14h30',
          userMsg: 'Quinta às 14h30 fica ótimo pra mim!',
          userTime: '10:23',
          aiMsg: 'Combinado, Carla! Já deixei quinta-feira às 14h30 reservado no seu nome na nossa agenda e mandei os detalhes certinhos do endereço. Na véspera eu passo aqui só pra confirmar com você, beleza?',
          aiTime: '10:23',
          stateClass: 'is-green',
          stateText: 'Qui 14h30 · Carla Mendes · Google Calendar ✓',
          stateRight: 'CONFIRMADO',
          onAnswer: function () { renderAgendaWidget('quinta'); }
        },
        sexta: {
          label: 'Tem sexta de manhã?',
          userMsg: 'Pensando melhor, quinta vai ficar corrido. Tem na sexta de manhã?',
          userTime: '10:24',
          aiMsg: 'Sem problema nenhum! Na sexta pela manhã tenho horários livres às 09h30 e às 11h00. Se um desses ficar mais tranquilo pra você, me diz qual prefere que eu já deixo reservado agora.',
          aiTime: '10:24',
          stateClass: 'is-blue',
          stateText: 'Agenda atualizada para Sexta · 09h30 e 11h00 livres ✓',
          stateRight: 'SEXTA',
          onAnswer: function () { renderAgendaWidget('sexta'); }
        },
        remarcar: {
          label: 'E se precisar remarcar?',
          userMsg: 'Se acontecer algum imprevisto, consigo remarcar por aqui mesmo?',
          userTime: '10:25',
          aiMsg: 'Consegue sim, super tranquilo! É só me chamar aqui no WhatsApp que eu olho os próximos horários disponíveis na hora e troco sua reserva sem nenhuma burocracia.',
          aiTime: '10:25',
          stateClass: 'is-green',
          stateText: 'Remarcação automática ativa ✓',
          stateRight: 'SEM BUROCRACIA',
          onAnswer: function () { renderAgendaWidget('remarcar'); }
        }
      }
    },
    kanban: {
      defaultStatus: 'CRM Kanban · memória ativa',
      senderLabel: 'ALM AI · Comercial',
      resetWidget: function () { renderKanbanPreset('initial'); },
      prompts: {
        orcamento: {
          label: 'Mandar orçamento',
          userMsg: 'Pode me mandar o orçamento atualizado aqui mesmo pra eu olhar.',
          userTime: '15:09',
          aiMsg: 'Prontinho, Lucas! Enviei o arquivo atualizado com o valor à vista no Pix e a opção parcelada em 3x. Dá uma olhada com calma e me fala o que achou, já deixei sua proposta separada por aqui.',
          aiTime: '15:09',
          stateClass: 'is-orange',
          stateText: 'Card "Lucas R." em [Orçamento] · tag "Proposta enviada"',
          stateRight: 'KANBAN',
          onAnswer: function () { renderKanbanPreset('orcamento'); }
        },
        agenda: {
          label: 'Confirmar agenda',
          userMsg: 'Gostei! Vamos alinhar amanhã às 10h rapidinho antes de bater o martelo?',
          userTime: '15:10',
          aiMsg: 'Fechado! Já reservei amanhã às 10h00 na nossa agenda com todo o resumo do seu pedido anexado, assim a conversa vai direto ao ponto e você não precisa explicar tudo de novo.',
          aiTime: '15:10',
          stateClass: 'is-blue',
          stateText: 'Card "Lucas R." movido para [Agendado] · tag "Amanhã 10h"',
          stateRight: 'AGENDADO',
          onAnswer: function () { renderKanbanPreset('agenda'); }
        },
        fechar: {
          label: 'Fechar pedido',
          userMsg: 'Nem precisa da reunião, já decidi fechar no Pix agora mesmo.',
          userTime: '15:11',
          aiMsg: 'Aí sim, Lucas! Fico feliz demais. Já gerei seu link Pix de R$ 380,00 aqui embaixo e marquei seu pedido como fechado. Assim que confirmar, nossa equipe já recebe tudo organizado pra iniciar.',
          aiTime: '15:11',
          stateClass: 'is-pix',
          stateIcon: PIX_DIAMOND_SVG,
          stateText: 'Card "Lucas R." movido para [Fechado] · Pix R$ 380 ✓',
          stateRight: 'FECHADO ✓',
          onAnswer: function () { renderKanbanPreset('fechar'); }
        }
      }
    },
    followup: {
      defaultStatus: 'Retomada automática · 48h',
      senderLabel: 'ALM AI · Follow-up',
      resetWidget: function () { renderFollowupTimeline('initial'); },
      prompts: {
        responder: {
          label: 'Simular resposta do cliente',
          userMsg: 'Opa! Correria pura aqui, acabei esquecendo. Ainda tá valendo aquele valor no Pix?',
          userTime: '11:08',
          aiMsg: 'Imagina, sei bem como é essa correria! Tá valendo sim, mantive os R$ 620,00 com a condição do Pix reservados pra você. Já tô mandando o link aqui embaixo pra facilitar e a gente já deixar tudo certo, beleza?',
          aiTime: '11:08',
          stateClass: 'is-green',
          stateIcon: PIX_DIAMOND_SVG,
          stateText: 'Pix recuperado · + R$ 620,00 ✓',
          stateRight: 'RECUPERADO ↗',
          onAnswer: function () { renderFollowupTimeline('responder'); }
        },
        sexta: {
          label: 'Pedir pra chamar sexta',
          userMsg: 'Agora tô no meio da rua, consegue me chamar na sexta de manhã?',
          userTime: '11:09',
          aiMsg: 'Combinado, Rafael! Pode deixar comigo que na sexta-feira às 9h eu te dou um alô rapidinho por aqui, sem te atrapalhar agora. Bom trabalho aí!',
          aiTime: '11:09',
          stateClass: 'is-blue',
          stateText: 'Nova retomada agendada · Sex 09h00 ✓',
          stateRight: 'AGENDADO',
          onAnswer: function () { renderFollowupTimeline('sexta'); }
        },
        parcelar: {
          label: 'Dúvida sobre parcelamento',
          userMsg: 'Fiquei só na dúvida se vocês parcelam no cartão sem juros.',
          userTime: '11:10',
          aiMsg: 'Parcelamos sim! Você pode fazer em até 3x sem juros no cartão ou garantir o valor de R$ 620,00 à vista no Pix. Qual dessas opções fica mais confortável pra você hoje?',
          aiTime: '11:10',
          stateClass: 'is-green',
          stateText: 'Objeção respondida · Lead reaquecido ✓',
          stateRight: 'REAQUECIDO',
          onAnswer: function () { renderFollowupTimeline('parcelar'); }
        }
      }
    },
    simulador_pausa: {
      defaultStatus: 'Status: IA ATIVA · teste seguro',
      senderLabel: 'ALM AI · Sandbox',
      resetWidget: function () { updatePauseUI(false); },
      prompts: {
        desconto: {
          label: 'Pedir 40% de desconto',
          userMsg: 'Se eu pagar hoje no Pix, você consegue fazer 40% de desconto?',
          userTime: '19:41',
          aiMsg: 'Adoraria conseguir esse desconto pra você, mas nossa margem máxima já tá aplicada: consigo te fazer 5% no Pix ou 3x sem juros no cartão. Se for um pedido em quantidade maior, posso chamar o responsável aqui pra avaliar com você.',
          aiTime: '19:41',
          stateClass: 'is-green',
          stateText: 'Regra comercial respeitada · Margem protegida ✓',
          stateRight: 'REGRA OK',
          onAnswer: function () { updatePauseUI(false); }
        },
        noite: {
          label: 'Chamar às 23h',
          userMsg: 'Oi, desculpa mandar mensagem essa hora! Tem alguém aí às 23h?',
          userTime: '23:02',
          aiMsg: 'Sem problema nenhum, por aqui a gente te atende a qualquer hora! Pode me contar o que você precisa que eu já te passo valores, opções ou deixo seu horário reservado pra amanhã cedinho.',
          aiTime: '23:02',
          stateClass: 'is-blue',
          stateText: 'Atendimento 24h ativo · Nenhum lead perdido ✓',
          stateRight: '24H ATIVO',
          onAnswer: function () { updatePauseUI(false); }
        },
        vip: {
          label: 'Caso VIP → Pausar IA',
          userMsg: 'Quero fechar um pedido corporativo pra 15 unidades, preciso falar direto com o dono.',
          userTime: '19:43',
          aiMsg: 'Perfeito! Pra um projeto desse porte, vou passar sua conversa agora mesmo pro nosso responsável, já com tudo o que você me contou resumido na tela. Em instantes ele continua com você por aqui.',
          aiTime: '19:43',
          stateClass: 'is-orange',
          stateText: 'VOCÊ ASSUMIU · IA pausada nesta conversa · Histórico na tela',
          stateRight: 'PAUSADA',
          onAnswer: function () { updatePauseUI(true); }
        }
      }
    }
  };

  // Salva o HTML inicial de cada feed para permitir reset limpo
  const initialFeeds = {};
  const typingTimers = {};
  Object.keys(simScenarios).forEach((tabKey) => {
    const feed = document.getElementById('sim-feed-' + tabKey);
    if (feed) initialFeeds[tabKey] = feed.innerHTML;
  });

  function runMiniSimulation(tabKey, promptKey, btnEl) {
    const scenario = simScenarios[tabKey];
    if (!scenario || !scenario.prompts || !scenario.prompts[promptKey]) return;
    const item = scenario.prompts[promptKey];
    const feedEl = document.getElementById('sim-feed-' + tabKey);
    const statusEl = document.getElementById('sim-status-' + tabKey);
    const cardEl = document.querySelector('[data-sim-card="' + tabKey + '"]');
    if (!feedEl) return;

    if (typingTimers[tabKey]) {
      clearTimeout(typingTimers[tabKey]);
      typingTimers[tabKey] = null;
    }

    // Atualiza estado visual dos botões de prompt desta aba
    if (cardEl) {
      cardEl.querySelectorAll('.wa-prompt-btn').forEach((b) => {
        b.classList.remove('is-active');
      });
      if (btnEl) {
        btnEl.classList.add('is-active', 'is-tested');
        const arrow = btnEl.querySelector('.wa-prompt-arrow');
        if (arrow) arrow.textContent = '✓';
      }
      const resetBtn = cardEl.querySelector('[data-sim-reset]');
      if (resetBtn) resetBtn.classList.add('is-visible');
    }

    // Tracking Mini Clarity + Meta Pixel (SimulatorStart + sim_prompt)
    if (window.ALMTracking) {
      window.ALMTracking.trackSimPrompt(tabKey, promptKey, item.label);
    }

    const userBubbleHtml =
      '<div class="wa-msg-in">' +
        escapeHtml(item.userMsg) +
        '<div class="wa-msg-meta"><span>' + escapeHtml(item.userTime) + '</span></div>' +
      '</div>';

    const typingHtml =
      '<div class="wa-typing-bubble" data-sim-typing="true">' +
        '<span>ALM AI digitando</span>' +
        '<span class="typing-dots" aria-hidden="true"><i></i><i></i><i></i></span>' +
      '</div>';

    const replyHtml =
      '<div class="wa-msg-out">' +
        '<div class="wa-msg-sender">' + escapeHtml(scenario.senderLabel) + '</div>' +
        escapeHtml(item.aiMsg) +
        '<div class="wa-msg-meta"><span>' + escapeHtml(item.aiTime) + '</span><span class="wa-ticks" aria-hidden="true">✓✓</span></div>' +
      '</div>';

    const stateCardHtml =
      '<div class="wa-state-card ' + escapeHtml(item.stateClass || 'is-green') + '" data-sim-state="' + escapeHtml(promptKey) + '">' +
        '<span class="wa-state-left">' +
          (item.stateIcon || '<span>✦</span>') +
          '<span>' + escapeHtml(item.stateText) + '</span>' +
        '</span>' +
        '<span>' + escapeHtml(item.stateRight || 'OK') + '</span>' +
      '</div>';

    if (REDUCED_MOTION) {
      feedEl.innerHTML = userBubbleHtml + replyHtml + stateCardHtml;
      if (statusEl) {
        statusEl.textContent = scenario.defaultStatus;
        statusEl.classList.remove('is-paused');
      }
      if (typeof item.onAnswer === 'function') item.onAnswer();
      if (window.ALMTracking) window.ALMTracking.trackSimComplete(tabKey, promptKey);
      return;
    }

    // Fase 1: cliente envia + ALM AI digitando... (~400ms)
    feedEl.innerHTML = userBubbleHtml + typingHtml;
    if (statusEl) {
      statusEl.textContent = 'ALM AI digitando...';
      statusEl.classList.remove('is-paused');
    }

    typingTimers[tabKey] = setTimeout(() => {
      typingTimers[tabKey] = null;
      feedEl.innerHTML = userBubbleHtml + replyHtml + stateCardHtml;
      if (statusEl) {
        statusEl.textContent = scenario.defaultStatus;
        statusEl.classList.remove('is-paused');
      }
      if (typeof item.onAnswer === 'function') item.onAnswer();
      if (window.ALMTracking) window.ALMTracking.trackSimComplete(tabKey, promptKey);
    }, 400);
  }

  function resetMiniSimulation(tabKey) {
    const scenario = simScenarios[tabKey];
    const feedEl = document.getElementById('sim-feed-' + tabKey);
    const statusEl = document.getElementById('sim-status-' + tabKey);
    const cardEl = document.querySelector('[data-sim-card="' + tabKey + '"]');
    if (typingTimers[tabKey]) {
      clearTimeout(typingTimers[tabKey]);
      typingTimers[tabKey] = null;
    }
    if (feedEl && initialFeeds[tabKey]) feedEl.innerHTML = initialFeeds[tabKey];
    if (statusEl && scenario) {
      statusEl.textContent = scenario.defaultStatus;
      statusEl.classList.remove('is-paused');
    }
    if (scenario && typeof scenario.resetWidget === 'function') scenario.resetWidget();
    if (cardEl) {
      cardEl.querySelectorAll('.wa-prompt-btn').forEach((b) => {
        b.classList.remove('is-active');
      });
      const resetBtn = cardEl.querySelector('[data-sim-reset]');
      if (resetBtn) resetBtn.classList.remove('is-visible');
    }
  }

  if (showcaseStageEl) {
    showcaseStageEl.addEventListener('click', (e) => {
      const promptBtn = e.target && e.target.closest ? e.target.closest('.wa-prompt-btn[data-sim-tab]') : null;
      if (promptBtn) {
        const tabKey = promptBtn.getAttribute('data-sim-tab');
        const promptKey = promptBtn.getAttribute('data-sim-prompt');
        runMiniSimulation(tabKey, promptKey, promptBtn);
        return;
      }
      const resetBtn = e.target && e.target.closest ? e.target.closest('[data-sim-reset]') : null;
      if (resetBtn) {
        resetMiniSimulation(resetBtn.getAttribute('data-sim-reset'));
      }
    });
  }

  /* ============================================================================
   * 4. BLOCO 4 · CARROSSEL SCROLL-SNAP NAS 3 CENAS (MOBILE)
   * ========================================================================== */
  const scenesTrack = document.getElementById('scenes-track');
  const sceneCards = document.querySelectorAll('#scenes-track .scene-card');
  const sceneDots = document.querySelectorAll('#scenes-dots .scene-dot');

  function setActiveScene(idx) {
    sceneCards.forEach((c, i) => c.classList.toggle('is-active-snap', i === idx));
    sceneDots.forEach((d, i) => d.classList.toggle('active', i === idx));
  }

  if (scenesTrack && sceneCards.length) {
    let scrollRaf = null;
    scenesTrack.addEventListener('scroll', () => {
      if (scrollRaf) return;
      scrollRaf = window.requestAnimationFrame(() => {
        scrollRaf = null;
        const center = scenesTrack.scrollLeft + scenesTrack.clientWidth / 2;
        let closestIdx = 0;
        let closestDist = Infinity;
        sceneCards.forEach((card, idx) => {
          const cardCenter = card.offsetLeft + card.offsetWidth / 2;
          const dist = Math.abs(cardCenter - center);
          if (dist < closestDist) {
            closestDist = dist;
            closestIdx = idx;
          }
        });
        setActiveScene(closestIdx);
      });
    }, { passive: true });

    sceneDots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const idx = parseInt(dot.getAttribute('data-scene-dot'), 10) || 0;
        const targetCard = sceneCards[idx];
        if (targetCard) {
          scenesTrack.scrollTo({
            left: targetCard.offsetLeft - 18,
            behavior: REDUCED_MOTION ? 'auto' : 'smooth'
          });
          setActiveScene(idx);
        }
      });
    });
  }

  /* ============================================================================
   * 5. VALUE STACK ACORDEÃO MOBILE + REVEAL DE SEÇÕES
   * ========================================================================== */
  const vsWrap = document.getElementById('value-stack-wrap');
  const vsToggle = document.getElementById('value-stack-toggle');
  if (vsWrap && vsToggle) {
    vsToggle.addEventListener('click', () => {
      const open = vsWrap.classList.toggle('is-open');
      vsToggle.setAttribute('aria-expanded', String(open));
      if (window.ALMTracking) {
        window.ALMTracking.trackControlEvent('value_stack_toggle', open ? 'open' : 'close');
      }
    });
  }

  const revealTargets = document.querySelectorAll('.reveal, .slide-left, .slide-right, .clip-reveal');
  if (!REDUCED_MOTION && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealTargets.forEach((el) => io.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add('is-visible'));
  }

  /* ============================================================================
   * 6. FAQ ACORDEÃO GRID SUAVE (0fr -> 1fr)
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

    // Eventos aceitos nativamente pelo /api/track (preservado intacto)
    const SERVER_ALLOWED_EVENTS = new Set([
      'pageview', 'heartbeat', 'scroll', 'view_plans', 'cta_click',
      'plan_select', 'cycle_select', 'video_open', 'video_play',
      'video_complete', 'faq_open', 'pause_toggle', 'checkout_click', 'page_exit'
    ]);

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
    let firedSimStart = false;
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

    function buildControlEvent(eventType, extra) {
      const attr = getAttribution();
      return Object.assign({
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
    }

    function postToTrack(bodyObj, useBeacon) {
      const body = JSON.stringify(bodyObj);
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

    function sendControlTrack(eventType, extra, useBeacon) {
      const primary = buildControlEvent(eventType, extra);
      if (SERVER_ALLOWED_EVENTS.has(eventType)) {
        postToTrack(primary, useBeacon);
        return;
      }
      // Para eventos estendidos (ex.: sim_prompt), envia batch com fallback cta_click para manter /api/track 100% 200 OK
      const fallbackMeta = Object.assign({ original_event: eventType }, (extra && extra.meta) || {});
      const fallback = buildControlEvent('cta_click', Object.assign({}, extra || {}, {
        label: (extra && extra.label) ? extra.label : eventType,
        meta: fallbackMeta
      }));
      postToTrack({ events: [primary, fallback] }, useBeacon);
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

    // Seletor de ciclo dos planos (V7.6) + Faixa Dinâmica por Ciclo + Abas Mobile (Pro ★ padrão)
    const billingSwitchEl = document.getElementById('billing-switch');
    const billingBtns = document.querySelectorAll('.billing-btn');
    const plansGridEl = document.getElementById('plans-grid') || document.querySelector('.plans-grid');
    const planTabsMobileEl = document.getElementById('plan-tabs-mobile');
    const planTabBtns = document.querySelectorAll('.plan-tab-btn');
    const planCards = document.querySelectorAll('[data-plan-card]');
    const cycleIndexMap = { monthly: '0', quarterly: '1', annual: '2' };
    const periodMap = { monthly: '/mês', quarterly: '/trimestre', annual: '/ano' };
    const subnoteMap = {
      essencial: {
        monthly: 'Cobrança mensal · R$ 97/mês',
        quarterly: 'equivale a R$ 82/mês',
        annual: 'equivale a R$ 66/mês'
      },
      pro: {
        monthly: 'Cobrança mensal · R$ 197/mês',
        quarterly: 'equivale a R$ 165/mês',
        annual: 'equivale a R$ 133/mês'
      },
      escala: {
        monthly: 'Cobrança mensal · R$ 397/mês',
        quarterly: 'equivale a R$ 332/mês',
        annual: 'equivale a R$ 266/mês'
      }
    };
    const cycleBandMap = {
      essencial: {
        monthly: {
          headline: 'Entrada leve, sem fidelidade',
          items: [
            'Cancele em 1 clique direto no painel quando quiser',
            'Acesso imediato após o pagamento + garantia de 7 dias'
          ]
        },
        quarterly: {
          headline: 'Economize R$ 44 · preço congelado por 3 meses',
          items: [
            'Pagamento único trimestral, sem cobrança todo mês',
            'Acesso imediato na hora + garantia total de 7 dias'
          ]
        },
        annual: {
          headline: 'Economize R$ 367 · quase 4 meses grátis',
          items: [
            'Preço travado por 12 meses, imune a reajustes em 2027',
            'Todas as atualizações do plano inclusas o ano todo + garantia de 7 dias'
          ]
        }
      },
      pro: {
        monthly: {
          headline: 'Entrada flexível, sem fidelidade',
          items: [
            'Cancele em 1 clique direto no painel quando quiser',
            'Acesso imediato após o pagamento + garantia de 7 dias'
          ]
        },
        quarterly: {
          headline: 'Economize R$ 94 · preço congelado por 3 meses',
          items: [
            'Pagamento único trimestral, sem cobrança todo mês',
            'Acesso imediato na hora + garantia total de 7 dias'
          ]
        },
        annual: {
          headline: 'Economize R$ 767 · quase 4 meses grátis',
          items: [
            'Preço travado por 12 meses, imune a reajustes em 2027',
            'Todas as atualizações do plano inclusas o ano todo + garantia de 7 dias'
          ]
        }
      },
      escala: {
        monthly: {
          headline: 'Flexibilidade mensal, sem fidelidade',
          items: [
            'Cancele em 1 clique direto no painel quando quiser',
            'Acesso imediato após o pagamento + garantia de 7 dias'
          ]
        },
        quarterly: {
          headline: 'Economize R$ 194 · preço congelado por 3 meses',
          items: [
            'Pagamento único trimestral, sem cobrança todo mês',
            'Acesso imediato na hora + garantia total de 7 dias'
          ]
        },
        annual: {
          headline: 'Economize R$ 1.567 · quase 4 meses grátis',
          items: [
            'Preço travado por 12 meses, imune a reajustes em 2027',
            'Todas as atualizações do plano inclusas o ano todo + garantia de 7 dias'
          ]
        }
      }
    };
    const priceFlipTimers = {};
    let currentMobilePlan = 'pro';

    function renderCycleBand(plan, cycle) {
      const bandData = cycleBandMap[plan] && cycleBandMap[plan][cycle];
      if (!bandData) return;
      const bandEl = document.querySelector('[data-cycle-band-for="' + plan + '"]');
      const headEl = document.querySelector('[data-cycle-headline-for="' + plan + '"]');
      const itemsEl = document.querySelector('[data-cycle-items-for="' + plan + '"]');
      if (bandEl) bandEl.setAttribute('data-cycle-tone', cycle);
      if (headEl) headEl.textContent = bandData.headline;
      if (itemsEl) {
        itemsEl.innerHTML = bandData.items.map((txt) => (
          '<li><span class="cb-dot" aria-hidden="true">✦</span><span>' + escapeHtml(txt) + '</span></li>'
        )).join('');
      }
    }

    function applyMobilePlanTab(planKey, isUserClick) {
      if (!PLAN_CATALOG[planKey]) return;
      currentMobilePlan = planKey;
      if (plansGridEl) plansGridEl.setAttribute('data-active-plan', planKey);
      planTabBtns.forEach((btn) => {
        const active = btn.getAttribute('data-plan-tab') === planKey;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      });
      planCards.forEach((card) => {
        const active = card.getAttribute('data-plan-card') === planKey;
        card.classList.toggle('is-mobile-active', active);
      });
      if (isUserClick) {
        sendPixelCustom('PlanTabSelect', { plan: planKey, cycle: currentCycle });
        sendControlTrack('plan_select', { label: 'plan_tab_' + planKey, plan_code: planKey, billing_cycle: currentCycle }, false);
      }
    }

    if (planTabsMobileEl) {
      planTabsMobileEl.addEventListener('click', (e) => {
        const btn = e.target && e.target.closest ? e.target.closest('.plan-tab-btn') : null;
        if (!btn) return;
        applyMobilePlanTab(btn.getAttribute('data-plan-tab'), true);
      });
    } else {
      planTabBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          applyMobilePlanTab(btn.getAttribute('data-plan-tab'), true);
        });
      });
    }

    function applyBillingCycle(cycle, isUserClick) {
      if (!periodMap[cycle]) return;
      const cycleChanged = currentCycle !== cycle;
      currentCycle = cycle;
      if (billingSwitchEl) {
        billingSwitchEl.setAttribute('data-active-index', cycleIndexMap[cycle] || '0');
      }
      billingBtns.forEach((b) => {
        const active = b.getAttribute('data-cycle') === cycle;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      if (plansGridEl) plansGridEl.setAttribute('data-active-cycle', cycle);

      document.querySelectorAll('.plan-amount').forEach((amt) => {
        const plan = amt.getAttribute('data-plan');
        const nextPrice = amt.getAttribute('data-' + cycle);
        const per = document.querySelector('[data-period-for="' + plan + '"]');
        const sub = document.querySelector('[data-subnote-for="' + plan + '"]');

        if (priceFlipTimers[plan]) {
          clearTimeout(priceFlipTimers[plan]);
          priceFlipTimers[plan] = null;
        }
        amt.classList.remove('flip-out', 'flip-in');

        const commitPlanValues = () => {
          if (currentCycle !== cycle) return;
          amt.textContent = nextPrice;
          if (per) per.textContent = periodMap[cycle];
          if (sub && subnoteMap[plan]) sub.textContent = subnoteMap[plan][cycle];
          renderCycleBand(plan, cycle);
        };

        if (isUserClick && cycleChanged && !REDUCED_MOTION) {
          amt.classList.add('flip-out');
          priceFlipTimers[plan] = setTimeout(() => {
            priceFlipTimers[plan] = null;
            if (currentCycle !== cycle) {
              amt.classList.remove('flip-out', 'flip-in');
              return;
            }
            commitPlanValues();
            amt.classList.remove('flip-out');
            amt.classList.add('flip-in');
            void amt.offsetWidth;
            amt.classList.remove('flip-in');
          }, 95);
        } else {
          commitPlanValues();
        }
      });

      refreshAllCheckoutLinks(cycle);
      if (isUserClick) {
        sendPixelCustom('CycleSelect', { cycle: cycle });
        sendControlTrack('cycle_select', { label: 'cycle_' + cycle, billing_cycle: cycle }, false);
      }
    }

    if (billingSwitchEl) {
      billingSwitchEl.addEventListener('click', (e) => {
        const btn = e.target && e.target.closest ? e.target.closest('.billing-btn') : null;
        if (!btn) return;
        applyBillingCycle(btn.getAttribute('data-cycle'), true);
      });
    } else {
      billingBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          applyBillingCycle(btn.getAttribute('data-cycle'), true);
        });
      });
    }

    const initialAttr = getAttribution();
    if (initialAttr.plan && PLAN_CATALOG[initialAttr.plan]) {
      applyMobilePlanTab(initialAttr.plan, false);
    } else {
      applyMobilePlanTab('pro', false);
    }
    if (initialAttr.cycle && periodMap[initialAttr.cycle]) {
      applyBillingCycle(initialAttr.cycle, false);
    } else {
      applyBillingCycle(currentCycle, false);
    }

    // 1) PageView (Pixel + CAPI + Mini Clarity)
    sendDualMetaEvent('PageView', {
      content_name: 'ALM AI LP V7.6',
      content_category: 'saas'
    }, true, false);
    sendControlTrack('pageview', { label: 'lp_v76_open' }, false);

    // 2) ViewContent quando #planos entra em foco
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
                  content_name: 'Planos ALM AI V7.6',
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

    // 4) Tempo real de permanência (heartbeat a cada 10s ativo)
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
      if (
        !target ||
        target.hasAttribute('data-signup-cta') ||
        target.classList.contains('billing-btn') ||
        target.classList.contains('plan-tab-btn') ||
        target.classList.contains('faq-trigger') ||
        target.classList.contains('push-dot') ||
        target.classList.contains('tab-pill') ||
        target.classList.contains('compare-switch-btn') ||
        target.classList.contains('scene-dot') ||
        target.classList.contains('wa-prompt-btn') ||
        target.classList.contains('wa-reset-btn') ||
        target.id === 'pause-ia-btn' ||
        target.id === 'value-stack-toggle' ||
        target.id === 'stage-prev-btn' ||
        target.id === 'stage-next-btn'
      ) return;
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
      trackTabSelect: function (tabKey) {
        sendPixelCustom('WorkModuleSelect', { module: tabKey });
        sendPixelCustom('TabSelect', { tab: tabKey });
        sendControlTrack('tab_select', { label: 'tab_' + tabKey, meta: { tab: tabKey } }, false);
      },
      trackCompareToggle: function (mode) {
        sendPixelCustom('CompareToggle', { mode: mode });
        sendControlTrack('compare_toggle', { label: 'compare_' + mode, meta: { mode: mode } }, false);
      },
      trackSimPrompt: function (tabKey, promptKey, promptLabel) {
        if (!firedSimStart) {
          firedSimStart = true;
          sendPixelCustom('SimulatorStart', { tab: tabKey, prompt: promptKey });
        }
        sendPixelCustom('SimPrompt', { tab: tabKey, prompt: promptKey, prompt_label: promptLabel || promptKey });
        sendControlTrack('sim_prompt', {
          label: 'sim_prompt:' + tabKey + ':' + promptKey,
          meta: { tab: tabKey, prompt: promptKey, prompt_label: promptLabel || promptKey }
        }, false);
      },
      trackSimComplete: function (tabKey, promptKey) {
        sendPixelCustom('SimulatorComplete', { tab: tabKey, prompt: promptKey });
      },
      trackControlEvent: function (type, label) {
        sendControlTrack(type, { label: label || type }, false);
      }
    };
  })();
})();
