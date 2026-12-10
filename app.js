(function () {
      document.documentElement.classList.add('js-ready');

      /* 1. SCROLL REVEAL SUAVE */
      const revealEls = document.querySelectorAll('[data-reveal]');
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              io.unobserve(entry.target);
            }
          });
        }, { threshold: 0.12 });
        revealEls.forEach((el) => io.observe(el));
      } else {
        revealEls.forEach((el) => el.classList.add('is-visible'));
      }

      /* 2. ANIMAÇÃO AO VIVO DO WHATSAPP NO HERO */
      const heroChatBody = document.getElementById('heroChatBody');
      const heroPhoneStatus = document.getElementById('heroPhoneStatus');
      const heroMascotStatus = document.getElementById('heroMascotStatus');
      const heroReplayBtn = document.getElementById('heroReplayBtn');
      let heroTimers = [];

      const heroScript = [
        { type: 'client', text: 'Oi! Queria entender como funciona pra 2 unidades. Terça de manhã?', time: '22:14', delay: 400 },
        { type: 'typing', delay: 1100 },
        { type: 'agent', text: 'Atendemos sim! Na terça tenho 9h e 10h30. Qual fica melhor pra você?', time: '22:14', delay: 2150 },
        { type: 'client', text: '10h30, meu sócio entra junto.', time: '22:15', delay: 3400 },
        { type: 'typing', delay: 4050 },
        { type: 'agent', text: 'Combinado! Reunião marcada pra terça às 10h30.', time: '22:15', delay: 5000 },
        { type: 'event', text: '📅 GOOGLE CALENDAR · TERÇA 10H30 CONFIRMADA', delay: 5650 }
      ];

      function clearHeroTimers() {
        heroTimers.forEach(clearTimeout);
        heroTimers = [];
      }

      function removeTyping(container) {
        const old = container.querySelector('.wa-typing');
        if (old) old.remove();
      }

      function appendBubble(container, item) {
        removeTyping(container);
        if (item.type === 'typing') {
          const el = document.createElement('div');
          el.className = 'wa-typing';
          el.setAttribute('aria-label', 'Agente digitando');
          el.innerHTML = '<span></span><span></span><span></span>';
          container.appendChild(el);
        } else if (item.type === 'event') {
          const el = document.createElement('div');
          el.className = 'wa-event-toast';
          el.textContent = item.text;
          container.appendChild(el);
        } else {
          const el = document.createElement('div');
          el.className = 'wa-msg ' + item.type;
          const checks = item.type === 'agent' || item.type === 'human' ? '<span class="wa-checks">✓✓</span>' : '';
          el.innerHTML = '<div>' + item.text + '</div><div class="wa-msg-meta"><span>' + item.time + '</span>' + checks + '</div>';
          container.appendChild(el);
        }
        container.scrollTop = container.scrollHeight;
      }

      function playHeroSimulation() {
        clearHeroTimers();
        heroChatBody.innerHTML = '';
        heroPhoneStatus.textContent = '● online agora';
        heroMascotStatus.textContent = '● Plantão ativo';

        heroScript.forEach((step) => {
          const t = setTimeout(() => {
            if (step.type === 'typing') {
              heroPhoneStatus.textContent = '● digitando...';
              heroMascotStatus.textContent = '● Respondendo...';
            } else if (step.type === 'agent') {
              heroPhoneStatus.textContent = '● online agora';
              heroMascotStatus.textContent = '● Plantão ativo';
            } else if (step.type === 'event') {
              heroMascotStatus.textContent = '✓ Agenda confirmada';
            }
            appendBubble(heroChatBody, step);
          }, step.delay);
          heroTimers.push(t);
        });
      }

      heroReplayBtn.addEventListener('click', playHeroSimulation);
      playHeroSimulation();

      /* 3. SIMULAÇÃO INTERATIVA (MOMENTO 2 · 3 CENÁRIOS + RESPOSTA CLICÁVEL) */
      const scenarios = {
        agenda: {
          mascot: '#mascot-agenda',
          name: 'Agente de Agenda',
          shift: 'SÁBADO · 22H',
          badge: 'CRACHÁ · AGENDA',
          title: 'Bate o ponto sábado à noite',
          desc: 'Consulta horários livres no Google Calendar e confirma sem esperar segunda.',
          syncIdlePill: 'PRONTO',
          syncIdleTitle: 'Google Calendar conectado',
          syncIdleDetail: 'Clique na resposta do cliente abaixo pra ver o horário ser confirmado.',
          syncDonePill: 'CONFIRMADO',
          syncDoneTitle: 'Terça 10h30 salva no Google Calendar',
          syncDoneDetail: 'CRM atualizado: 2 unidades + participação do sócio registradas pro seu time.',
          initial: [
            { type: 'client', text: 'Oi! Vocês atendem empresa com duas unidades? Queria falar terça de manhã.', time: '22:14' },
            { type: 'agent', text: 'Atendemos, sim! Na terça tenho 9h e 10h30 livres. Qual fica melhor?', time: '22:14', tags: ['↑ SUA AGENDA'] }
          ],
          promptLabel: 'Responder como cliente: “10h30, meu sócio entra junto” →',
          replyClient: { type: 'client', text: '10h30, meu sócio vai participar também.', time: '22:15' },
          replyAgent: { type: 'agent', text: 'Combinado! Reunião confirmada pra terça às 10h30.', time: '22:15', tags: ['↑ SEU JEITO DE FALAR'] },
          eventText: '📅 EVENTO CRIADO · GOOGLE CALENDAR · TERÇA 10H30'
        },
        venda: {
          mascot: '#mascot-vendas',
          name: 'Agente de Vendas',
          shift: 'DOMINGO · 19H',
          badge: 'CRACHÁ · VENDAS',
          title: 'Informa preço e manda o link',
          desc: 'Passa suas condições cadastradas e envia o link de inscrição na hora.',
          syncIdlePill: 'CATÁLOGO ATIVO',
          syncIdleTitle: 'Catálogo e link de compra prontos',
          syncIdleDetail: 'Clique pra pedir o link de compra e ver a resposta imediata.',
          syncDonePill: 'LINK ENVIADO',
          syncDoneTitle: 'Checkout enviado no WhatsApp',
          syncDoneDetail: 'O link oficial foi enviado na conversa e o atendimento ficou registrado no painel.',
          initial: [
            { type: 'client', text: 'Oi! Quanto tá o curso de Excel? Dá pra dividir em 3 vezes?', time: '19:08' },
            { type: 'agent', text: 'O curso fica R$ 297. No cartão, dá pra dividir em 3x de R$ 99. Quer o link?', time: '19:08', tags: ['↑ SEU PREÇO', '↑ SUAS CONDIÇÕES'] }
          ],
          promptLabel: 'Responder como cliente: “Quero o link, por favor” →',
          replyClient: { type: 'client', text: 'Quero, por favor!', time: '19:09' },
          replyAgent: { type: 'agent', text: 'Claro! Aqui está o link da inscrição. Qualquer dúvida fico por aqui.', time: '19:09', tags: ['↑ LINK OFICIAL'] },
          eventText: '⚡ LINK DE COMPRA ENVIADO · REGISTRADO NO CRM'
        },
        retomada: {
          mascot: '#mascot-retomada',
          name: 'Agente de Retomada',
          shift: 'FOLLOWUP · +24H',
          badge: 'CRACHÁ · RETOMADA',
          title: 'Volta atrás de quem sumiu',
          desc: 'Retoma no prazo configurado e chama sua equipe quando entra negociação especial.',
          syncIdlePill: 'RETORNO ATIVO',
          syncIdleTitle: 'Acompanhando proposta aberta',
          syncIdleDetail: 'Clique abaixo pra testar um pedido de desconto fora da regra.',
          syncDonePill: 'IA PAUSADA · EQUIPE',
          syncDoneTitle: 'Sua equipe assumiu em 1 clique',
          syncDoneDetail: 'Histórico completo aberto na caixa de entrada, respondendo no mesmo WhatsApp.',
          initial: [
            { type: 'agent', text: 'Oi! Conseguiram ver a proposta pras duas unidades? Se ficou dúvida sobre a implantação, te ajudo por aqui.', time: '10:00', tags: ['↑ RETORNO AUTOMÁTICO'] }
          ],
          promptLabel: 'Responder como cliente: “Se fechar as duas, revê o valor?” →',
          replyClient: { type: 'client', text: 'Vimos sim. Se fechar as duas, consegue rever o valor?', time: '10:04' },
          replyAgent: { type: 'human', text: 'Oi! Aqui é da equipe comercial. Vi seu pedido pras duas unidades e já estou conferindo a condição especial.', time: '10:06', tags: ['↑ EQUIPE ASSUMIU'] },
          eventText: '✋ IA PAUSADA EM 1 CLIQUE · CONVERSA NA CAIXA DE ENTRADA'
        }
      };

      const simChatWindow = document.getElementById('simChatWindow');
      const simPromptArea = document.getElementById('simPromptArea');
      const simTopAvatar = document.getElementById('simTopAvatar');
      const simTopName = document.getElementById('simTopName');
      const simTopStatus = document.getElementById('simTopStatus');
      const simTopShift = document.getElementById('simTopShift');
      const simSideMascot = document.getElementById('simSideMascot');
      const simRoleBadge = document.getElementById('simRoleBadge');
      const simRoleTitle = document.getElementById('simRoleTitle');
      const simRoleDesc = document.getElementById('simRoleDesc');
      const simSyncPill = document.getElementById('simSyncPill');
      const simSyncTitle = document.getElementById('simSyncTitle');
      const simSyncDetail = document.getElementById('simSyncDetail');
      const simResetBtn = document.getElementById('simResetBtn');
      const simTabs = document.querySelectorAll('.sim-tab');

      let activeScenarioKey = 'agenda';
      let simTimers = [];

      function clearSimTimers() {
        simTimers.forEach(clearTimeout);
        simTimers = [];
      }

      function appendSimTags(tags) {
        if (!tags || !tags.length) return;
        const row = document.createElement('div');
        row.className = 'sim-callout-row';
        tags.forEach((t) => {
          const span = document.createElement('span');
          span.className = 'sim-callout-tag';
          span.textContent = t;
          row.appendChild(span);
        });
        simChatWindow.appendChild(row);
        simChatWindow.scrollTop = simChatWindow.scrollHeight;
      }

      function renderScenario(key) {
        clearSimTimers();
        activeScenarioKey = key;
        const sc = scenarios[key];

        simTabs.forEach((tab) => {
          const isMatch = tab.dataset.scenario === key;
          tab.classList.toggle('is-active', isMatch);
          tab.setAttribute('aria-selected', isMatch ? 'true' : 'false');
        });

        simTopAvatar.innerHTML = '<use href="' + sc.mascot + '"/>';
        simSideMascot.innerHTML = '<use href="' + sc.mascot + '"/>';
        simTopName.textContent = sc.name;
        simTopStatus.textContent = '● ativo no WhatsApp';
        simTopShift.textContent = sc.shift;
        simRoleBadge.textContent = sc.badge;
        simRoleTitle.textContent = sc.title;
        simRoleDesc.textContent = sc.desc;

        simSyncPill.textContent = sc.syncIdlePill;
        simSyncTitle.textContent = sc.syncIdleTitle;
        simSyncDetail.textContent = sc.syncIdleDetail;

        simChatWindow.innerHTML = '';
        sc.initial.forEach((msg) => {
          appendBubble(simChatWindow, msg);
          appendSimTags(msg.tags);
        });

        simPromptArea.innerHTML = '';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sim-quick-reply';
        btn.textContent = sc.promptLabel;
        btn.addEventListener('click', () => triggerInteractiveStep(sc, btn));
        simPromptArea.appendChild(btn);
      }

      function triggerInteractiveStep(sc, triggerBtn) {
        triggerBtn.disabled = true;
        triggerBtn.style.opacity = '0.5';
        if (window.ALMTracking) window.ALMTracking.trackSimStart(activeScenarioKey);
        appendBubble(simChatWindow, sc.replyClient);

        const t1 = setTimeout(() => {
          simTopStatus.textContent = '● digitando...';
          appendBubble(simChatWindow, { type: 'typing' });
        }, 380);

        const t2 = setTimeout(() => {
          simTopStatus.textContent = '● online agora';
          appendBubble(simChatWindow, sc.replyAgent);
          appendSimTags(sc.replyAgent.tags);
        }, 1250);

        const t3 = setTimeout(() => {
          appendBubble(simChatWindow, { type: 'event', text: sc.eventText });
          simSyncPill.textContent = sc.syncDonePill;
          simSyncTitle.textContent = sc.syncDoneTitle;
          simSyncDetail.textContent = sc.syncDoneDetail;
          simPromptArea.innerHTML = '<span class="mono-label" style="font-size:10.5px;color:var(--blue);">✓ CENA CONCLUÍDA · TESTE OUTRO TURNO ACIMA</span>';
          if (window.ALMTracking) window.ALMTracking.trackSimComplete(activeScenarioKey);
        }, 1800);

        simTimers.push(t1, t2, t3);
      }

      simTabs.forEach((tab) => {
        tab.addEventListener('click', () => {
          renderScenario(tab.dataset.scenario);
          if (window.ALMTracking) window.ALMTracking.trackSimStart(tab.dataset.scenario);
        });
      });
      simResetBtn.addEventListener('click', () => renderScenario(activeScenarioKey));
      renderScenario('agenda');

      /* 4. MICRO MÓDULOS INTERATIVOS (MOMENTO 3) */
      const qaSamples = [
        { q: '“Quanto custa e atende SP?”', a: '“Sai R$ 297 em até 3x. Atendemos toda SP!”' },
        { q: '“Vocês funcionam sábado?”', a: '“Atendimento 24h por aqui. Quer ver horários?”' },
        { q: '“Qual o prazo de entrega?”', a: '“Envio em até 24h após a confirmação!”' }
      ];
      let qaIdx = 0;
      const microQaQ = document.getElementById('microQaQ');
      const microQaA = document.getElementById('microQaA');
      setInterval(() => {
        qaIdx = (qaIdx + 1) % qaSamples.length;
        microQaQ.textContent = qaSamples[qaIdx].q;
        microQaA.textContent = qaSamples[qaIdx].a;
      }, 3600);

      const slotBtns = document.querySelectorAll('.slot-btn');
      const microCalConfirm = document.getElementById('microCalConfirm');
      slotBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          slotBtns.forEach((b) => b.classList.remove('is-picked'));
          btn.classList.add('is-picked');
          microCalConfirm.textContent = '✓ REUNIÃO CONFIRMADA · TERÇA ' + btn.dataset.slot;
          if (window.ALMTracking) window.ALMTracking.trackWorkModule('calendar_slot_' + btn.dataset.slot.replace(':', ''));
        });
      });

      /* 5. PAINEL DE SEGUNDA INTERATIVO (MOMENTO 4) */
      const leadsData = {
        camila: {
          mascot: '#mascot-agenda',
          name: 'Camila · 2 unidades',
          channel: 'ATENDIDO SÁBADO 22H14 · WHATSAPP',
          action: 'Informou condições e confirmou terça 10h30 no Google Calendar.',
          context: 'São duas unidades e o sócio entra junto na apresentação.',
          paused: false
        },
        rafael: {
          mascot: '#mascot-vendas',
          name: 'Rafael · Curso Excel',
          channel: 'ATENDIDO DOMINGO 19H08 · WHATSAPP',
          action: 'Passou o valor de R$ 297 em 3x e enviou o link oficial.',
          context: 'Link de compra enviado e atendimento registrado no funil do CRM.',
          paused: false
        },
        marcos: {
          mascot: '#mascot-retomada',
          name: 'Marcos · Proposta',
          channel: 'RETOMADO HOJE 08H12 · WHATSAPP',
          action: 'Retomou proposta aberta e sinalizou pedido de desconto fora da regra.',
          context: 'Pronto pra sua equipe assumir a negociação com o histórico na tela.',
          paused: true
        }
      };

      const leadItems = document.querySelectorAll('.lead-item');
      const panelMascot = document.getElementById('panelMascot');
      const panelLeadName = document.getElementById('panelLeadName');
      const panelLeadChannel = document.getElementById('panelLeadChannel');
      const panelLeadAction = document.getElementById('panelLeadAction');
      const panelLeadContext = document.getElementById('panelLeadContext');
      const panelAiToggle = document.getElementById('panelAiToggle');
      const panelStatusBanner = document.getElementById('panelStatusBanner');

      let currentLeadKey = 'camila';

      function updatePanelToggleUI() {
        const paused = leadsData[currentLeadKey].paused;
        panelAiToggle.classList.toggle('is-paused', paused);
        panelAiToggle.setAttribute('aria-pressed', paused ? 'true' : 'false');
        panelAiToggle.textContent = paused ? '✋ IA PAUSADA · RETOMAR AGENTE' : '● IA ATIVA · PAUSAR EM 1 CLIQUE';
        panelStatusBanner.innerHTML = paused
          ? '<span>👤 <strong>Sua equipe assumiu.</strong> A IA fica em silêncio nesta conversa até você reativar.</span>'
          : '<span>🤖 <strong>Agente ativo dentro das suas regras.</strong> Clique em pausar pra assumir no mesmo WhatsApp.</span>';
      }

      function selectLead(key) {
        currentLeadKey = key;
        const d = leadsData[key];
        leadItems.forEach((btn) => btn.classList.toggle('is-selected', btn.dataset.lead === key));
        panelMascot.innerHTML = '<use href="' + d.mascot + '"/>';
        panelLeadName.textContent = d.name;
        panelLeadChannel.textContent = d.channel;
        panelLeadAction.textContent = d.action;
        panelLeadContext.textContent = d.context;
        updatePanelToggleUI();
      }

      leadItems.forEach((btn) => btn.addEventListener('click', () => {
        selectLead(btn.dataset.lead);
        if (window.ALMTracking) window.ALMTracking.trackWorkModule('panel_lead_' + btn.dataset.lead);
      }));
      panelAiToggle.addEventListener('click', () => {
        leadsData[currentLeadKey].paused = !leadsData[currentLeadKey].paused;
        updatePanelToggleUI();
        if (window.ALMTracking) window.ALMTracking.trackWorkModule('panel_ai_toggle');
      });
      selectLead('camila');

      /* 6. ACORDEÃO DE DÚVIDAS */
      document.querySelectorAll('.faq-trigger').forEach((trigger, idx) => {
        trigger.addEventListener('click', () => {
          const item = trigger.closest('.faq-item');
          const wasOpen = item.classList.contains('is-open');
          document.querySelectorAll('.faq-item').forEach((i) => {
            i.classList.remove('is-open');
            i.querySelector('.faq-trigger').setAttribute('aria-expanded', 'false');
          });
          if (!wasOpen) {
            item.classList.add('is-open');
            trigger.setAttribute('aria-expanded', 'true');
            if (window.ALMTracking) window.ALMTracking.trackFaqOpen('faq_' + (idx + 1));
          }
        });
      });

      /* 7. TRACKEAMENTO AVANÇADO META PIXEL (4396005223955499) + CAPI + ATRIBUIÇÃO CROSS DOMAIN */
      (function initMetaTracking() {
        const ATTR_FIRST_KEY = 'alm_attr_first_v1';
        const ATTR_LAST_KEY = 'alm_attr_last_v1';
        const ATTR_TTL_MS = 90 * 24 * 60 * 60 * 1000;
        const ALLOWLIST_PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'plan'];
        const PLAN_META = {
          mensal: { id: 'alm_ai_mensal', name: 'ALM AI Mensal', monthlyPrice: 97.00 },
          trimestral: { id: 'alm_ai_trimestral', name: 'ALM AI Trimestral', monthlyPrice: 247.00 },
          anual: { id: 'alm_ai_anual', name: 'ALM AI Anual', monthlyPrice: 797.00 }
        };

        const firedSimStart = new Set();
        const firedSimComplete = new Set();
        const firedFaq = new Set();
        const firedWorkModules = new Set();
        let firedViewContent = false;

        function genEventId() {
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

        function writeCookie(name, value, maxAgeSec) {
          try {
            const secure = window.location.protocol === 'https:' ? '; Secure' : '';
            document.cookie = name + '=' + encodeURIComponent(value) + '; Path=/; Max-Age=' + maxAgeSec + '; SameSite=Lax' + secure;
          } catch {
            /* cookie blocked */
          }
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
          } catch {
            /* storage blocked */
          }
        }

        function captureAttribution() {
          const urlParams = new URLSearchParams(window.location.search);
          const fresh = {};
          ALLOWLIST_PARAMS.forEach((k) => {
            const v = urlParams.get(k);
            if (v && v.trim()) fresh[k] = v.trim().slice(0, 120);
          });

          const existingCookieFbc = readCookie('_fbc');
          if (fresh.fbclid) {
            if (existingCookieFbc && existingCookieFbc.endsWith('.' + fresh.fbclid)) {
              fresh.fbc = existingCookieFbc;
            } else {
              fresh.fbc = 'fb.1.' + Date.now() + '.' + fresh.fbclid;
              writeCookie('_fbc', fresh.fbc, 7776000);
            }
          } else if (existingCookieFbc && existingCookieFbc.startsWith('fb.')) {
            fresh.fbc = existingCookieFbc;
          }

          if (Object.keys(fresh).length > 0) {
            if (!safeStorageGet(ATTR_FIRST_KEY)) {
              safeStorageSet(ATTR_FIRST_KEY, fresh);
            }
            const prevLast = safeStorageGet(ATTR_LAST_KEY) || {};
            safeStorageSet(ATTR_LAST_KEY, Object.assign({}, prevLast, fresh));
          }

          const merged = getAttributionParams();
          if (merged.fbc && !readCookie('_fbc') && merged.fbc.startsWith('fb.')) {
            writeCookie('_fbc', merged.fbc, 7776000);
          }
        }

        function getAttributionParams() {
          const first = safeStorageGet(ATTR_FIRST_KEY) || {};
          const last = safeStorageGet(ATTR_LAST_KEY) || {};
          return Object.assign({}, first, last);
        }

        function getEffectiveFbc() {
          const cookieFbc = readCookie('_fbc');
          if (cookieFbc && cookieFbc.startsWith('fb.')) return cookieFbc;
          const attr = getAttributionParams();
          if (attr.fbc && attr.fbc.startsWith('fb.')) {
            writeCookie('_fbc', attr.fbc, 7776000);
            return attr.fbc;
          }
          if (attr.fbclid) {
            const created = 'fb.1.' + Date.now() + '.' + attr.fbclid;
            const prevLast = safeStorageGet(ATTR_LAST_KEY) || {};
            safeStorageSet(ATTR_LAST_KEY, Object.assign({}, prevLast, { fbc: created }));
            writeCookie('_fbc', created, 7776000);
            return created;
          }
          return '';
        }

        function withUtmParams(baseData) {
          const attr = getAttributionParams();
          const out = Object.assign({}, baseData || {});
          ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach((k) => {
            if (attr[k]) out[k] = attr[k];
          });
          return out;
        }

        function sendCapi(eventName, eventId, customData, useBeacon) {
          const fbp = readCookie('_fbp');
          const fbc = getEffectiveFbc();
          const payload = {
            event_name: eventName,
            event_id: eventId,
            event_source_url: window.location.href,
            custom_data: customData || {}
          };
          if (fbp) payload.fbp = fbp;
          if (fbc) payload.fbc = fbc;
          if (sessionId) payload.alm_sid = sessionId;

          const body = JSON.stringify(payload);
          if (useBeacon && navigator.sendBeacon) {
            try {
              const blob = new Blob([body], { type: 'application/json' });
              if (navigator.sendBeacon('/api/meta-capi', blob)) return;
            } catch {
              /* fallback to fetch */
            }
          }
          try {
            fetch('/api/meta-capi', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: body,
              keepalive: true
            }).catch(() => {});
          } catch {
            /* non-blocking */
          }
        }

        function sendDualEvent(eventName, customData, isStandard, useBeacon) {
          const eventId = genEventId();
          const enriched = withUtmParams(customData);
          if (typeof window.fbq === 'function') {
            try {
              window.fbq(isStandard ? 'track' : 'trackCustom', eventName, enriched, { eventID: eventId });
            } catch {
              /* ignore */
            }
          }
          sendCapi(eventName, eventId, enriched, !!useBeacon);
          return eventId;
        }

        function sendPixelCustom(eventName, customData) {
          if (typeof window.fbq === 'function') {
            try {
              window.fbq('trackCustom', eventName, customData || {});
            } catch {
              /* ignore */
            }
          }
          sendAnalyticsEvent(eventName, customData);
        }

        function sendAnalyticsEvent(eventName, params) {
          if (typeof window.gtag === 'function') {
            try {
              window.gtag('event', eventName, params || {});
            } catch {
              /* ignore */
            }
          }
          if (typeof window.clarity === 'function') {
            try {
              window.clarity('event', eventName);
            } catch {
              /* ignore */
            }
          }
        }

        // Carregamento automático opcional de GA4 e Microsoft Clarity quando configurados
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

        // ID anônimo de sessão da LP para correlacionar visita -> signup -> checkout no app
        const SESSION_KEY = 'alm_lp_sid_v1';
        let sessionId = '';
        try {
          sessionId = window.sessionStorage.getItem(SESSION_KEY) || '';
          if (!sessionId) {
            sessionId = genEventId();
            window.sessionStorage.setItem(SESSION_KEY, sessionId);
          }
        } catch {
          sessionId = genEventId();
        }

        function decorateSignupUrl(rawHref, planKey) {
          try {
            const url = new URL(rawHref);
            if (url.hostname !== 'almai.hubalmeida.com.br') return rawHref;
            const attr = getAttributionParams();
            ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'].forEach((k) => {
              if (attr[k]) url.searchParams.set(k, attr[k]);
            });
            const fbp = readCookie('_fbp');
            const fbc = getEffectiveFbc();
            if (fbp) url.searchParams.set('fbp', fbp);
            if (fbc) url.searchParams.set('fbc', fbc);
            if (sessionId) url.searchParams.set('alm_sid', sessionId);
            if (planKey && PLAN_META[planKey]) {
              url.searchParams.set('plan', planKey);
            }
            return url.toString();
          } catch {
            return rawHref;
          }
        }

        captureAttribution();

        // 1) PageView deduplicado (Pixel + CAPI, mesmo event_id)
        sendDualEvent('PageView', {
          content_name: 'ALM AI LP v3',
          content_category: 'saas'
        }, true, false);

        // 2) ViewContent quando #planos entra na viewport (mobile-safe: threshold 5% + fallback de rolagem)
        function triggerViewContentOnce() {
          if (firedViewContent) return;
          firedViewContent = true;
          const vcData = {
            content_name: 'Planos ALM AI',
            content_category: 'saas_plan',
            content_type: 'product',
            content_ids: ['alm_ai_mensal', 'alm_ai_trimestral', 'alm_ai_anual']
          };
          sendDualEvent('ViewContent', vcData, true, false);
          sendAnalyticsEvent('view_plans', vcData);
        }

        const plansEl = document.getElementById('planos');
        if (plansEl) {
          let viewTimer = null;
          if ('IntersectionObserver' in window) {
            const plansObserver = new IntersectionObserver((entries) => {
              entries.forEach((entry) => {
                if (firedViewContent) return;
                if (entry.isIntersecting) {
                  if (!viewTimer) {
                    viewTimer = setTimeout(() => {
                      triggerViewContentOnce();
                      plansObserver.disconnect();
                    }, 800);
                  }
                } else if (viewTimer) {
                  clearTimeout(viewTimer);
                  viewTimer = null;
                }
              });
            }, { threshold: [0.05, 0.15] });
            plansObserver.observe(plansEl);
          }
          const checkPlansFallback = () => {
            if (firedViewContent) return;
            const rect = plansEl.getBoundingClientRect();
            if (rect.top < window.innerHeight * 0.85 && rect.bottom > window.innerHeight * 0.15) {
              triggerViewContentOnce();
            }
          };
          window.addEventListener('scroll', checkPlansFallback, { passive: true });
        }

        // 3) SignupStart (custom) + decoração cross-domain de UTMs/fbclid/fbp/fbc/plan/alm_sid
        document.querySelectorAll('[data-signup-cta]').forEach((cta) => {
          const planKey = cta.dataset.plan || 'mensal';
          const ctaLocation = cta.dataset.ctaLocation || 'unknown';
          const refreshHref = () => {
            cta.href = decorateSignupUrl(cta.href, planKey);
          };
          refreshHref();
          cta.addEventListener('pointerdown', refreshHref, { passive: true });
          cta.addEventListener('touchstart', refreshHref, { passive: true });

          cta.addEventListener('click', () => {
            refreshHref();
            const planInfo = PLAN_META[planKey] || PLAN_META.mensal;
            const signupData = {
              plan: planKey,
              content_name: planInfo.name,
              content_ids: [planInfo.id],
              content_type: 'product',
              content_category: 'saas_subscription',
              plan_monthly_price: planInfo.monthlyPrice,
              cta_location: ctaLocation
            };
            sendDualEvent('SignupStart', signupData, false, true);
            sendAnalyticsEvent('signup_start', signupData);
          });
        });

        // 4) Tempo ativo na página (só conta aba visível: 15s, 30s, 60s, 120s + resumo na saída)
        const TIME_MILESTONES = [15, 30, 60, 120];
        const firedTimeMilestones = new Set();
        let engagedSeconds = 0;
        let maxScrollPct = 0;
        let exitSent = false;

        setInterval(() => {
          if (document.visibilityState !== 'visible') return;
          engagedSeconds += 1;
          TIME_MILESTONES.forEach((sec) => {
            if (engagedSeconds >= sec && !firedTimeMilestones.has(sec)) {
              firedTimeMilestones.add(sec);
              sendPixelCustom('TimeOnPage', { seconds: sec });
            }
          });
        }, 1000);

        // 5) Profundidade de rolagem (25%, 50%, 75%, 100%)
        const SCROLL_MILESTONES = [25, 50, 75, 100];
        const firedScrollMilestones = new Set();
        function checkScrollDepth() {
          const docH = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
          const pct = Math.min(100, Math.round((window.scrollY / docH) * 100));
          if (pct > maxScrollPct) maxScrollPct = pct;
          SCROLL_MILESTONES.forEach((m) => {
            if (pct >= m && !firedScrollMilestones.has(m)) {
              firedScrollMilestones.add(m);
              sendPixelCustom('ScrollDepth', { percent: m });
            }
          });
        }
        window.addEventListener('scroll', checkScrollDepth, { passive: true });

        // 6) Rastreamento universal de cliques em botões e links da LP
        document.addEventListener('click', (ev) => {
          const target = ev.target && ev.target.closest ? ev.target.closest('a, button') : null;
          if (!target || target.hasAttribute('data-signup-cta')) return;
          const label = (target.dataset.ctaLocation || target.dataset.scenario || target.dataset.slot || target.dataset.lead || target.id || target.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60);
          const href = target.tagName === 'A' ? (target.getAttribute('href') || '').slice(0, 120) : '';
          sendPixelCustom('ButtonClick', {
            button_label: label || 'button',
            button_tag: target.tagName.toLowerCase(),
            button_target: href || 'ui_action'
          });
        }, { passive: true });

        // 7) Resumo de sessão ao sair (tempo ativo total + rolagem máxima)
        function sendExitSummary() {
          if (exitSent || engagedSeconds < 2) return;
          exitSent = true;
          sendAnalyticsEvent('lp_session_summary', {
            engaged_seconds: engagedSeconds,
            max_scroll_pct: maxScrollPct
          });
        }
        window.addEventListener('pagehide', sendExitSummary);
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'hidden') sendExitSummary();
        });

        window.ALMTracking = {
          trackSimStart: function (scenario) {
            if (!scenario || firedSimStart.has(scenario)) return;
            firedSimStart.add(scenario);
            sendPixelCustom('SimulatorStart', { scenario: scenario });
          },
          trackSimComplete: function (scenario) {
            if (!scenario || firedSimComplete.has(scenario)) return;
            firedSimComplete.add(scenario);
            sendPixelCustom('SimulatorComplete', { scenario: scenario });
          },
          trackFaqOpen: function (faqId) {
            if (!faqId || firedFaq.has(faqId)) return;
            firedFaq.add(faqId);
            sendPixelCustom('FAQOpen', { faq_id: faqId });
          },
          trackWorkModule: function (moduleId) {
            if (!moduleId || firedWorkModules.has(moduleId)) return;
            firedWorkModules.add(moduleId);
            sendPixelCustom('WorkModuleSelect', { module_id: moduleId });
          }
        };
      })();
    })();
