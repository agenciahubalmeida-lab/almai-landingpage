# ALM AI · Landing Page V6 + Sala de Controle PWA (`/controle`)

Landing page oficial **V6** da **ALM AI** (`++ BY HUB ALMEIDA`) na branch `feat/lp-v6-sala-controle`, pronta para virada após atualização dos planos no Asaas via t3 code.

## O que entrou nesta versão

1. **Landing Page V6 (`index.html` + `app.js` + `assets/*.webp`):**
   - UI/UX V6 completa (Editorial Cinematográfico + SaaS Moderno + Hub Almeida) com as 4 fotos otimizadas em WebP (~308 KB no total, 100% limpas de metadados).
   - **Camada Sazonal de Fim de Ano** isolada com comentários `<!-- CAMADA SAZONAL FIM DE ANO: TROCAR EM 28/12 -->` nos 4 pontos exatos da copy V6 (reversão rápida em janeiro).
   - **Animações leves no Hero** (4 notificações oficiais em loop contínuo) + micro-interações no Bento Grid (Kanban vivo + toggle interativo `Pausar IA (1 clique)`).
   - **Modal player pronto** para o vídeo demo de 1 min do Luisinho (basta preencher `window.ALM_LP_CONFIG.demoVideoUrl` em `index.html`).
   - **Nova Grade Oficial** com seletor `Mensal` | `Trimestral` | `Anual`:
     - `Essencial`: R$ 97 / R$ 247 / R$ 797
     - `Pro`: R$ 197 / R$ 497 / R$ 1.597
     - `Escala`: R$ 397 / R$ 997 / R$ 3.197
   - Links de checkout decorados automaticamente com `?plan=essencial|pro|escala&cycle=monthly|quarterly|annual` + UTMs persistidos por 90 dias + `fbclid` + `fbp` + `fbc` + `alm_sid`.
   - **Meta Pixel (`4396005223955499`) + CAPI (`/api/meta-capi`)** deduplicados com `eventID` + `external_id` (`alm_sid`).

2. **Mini Clarity Próprio + Sala de Controle PWA (`/controle`):**
   - Coletor leve `POST /api/track` salvando sessões e jornada granular em Supabase Postgres (`supabase-sala-controle.sql`): permanência real ativa (`heartbeat` + `visibilitychange`/`pagehide`), scroll `25/50/75/100%`, cliques em CTAs/planos/vídeo/FAQ e atribuição completa por criativo (`utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`, `fbclid`).
   - Painel PWA restrito em `/controle` (`controle/manifest.json` + `/sw.js`), protegido por `CONTROL_ROOM_PASS` server-side + cookie `HttpOnly` assinado (`SameSite=Strict`), com `X-Robots-Tag: noindex, nofollow`.
   - **Notificação instantânea de venda no celular:** `POST /api/sales-webhook` (alinhado ao pacote do Apolo) valida `asaas-access-token`, garante idempotência por `asaas_payment_id`, correlaciona com a sessão `alm_sid` da LP e dispara **Web Push nativo (VAPID RFC 8291/8292)** direto pro celular instalado no PWA (além de `ntfy`, `WhatsApp UAZAPI` e `Pushover` se configurados).

## Checklist de virada segura

1. Rodar `supabase-sala-controle.sql` no SQL Editor do Supabase.
2. Gerar chaves VAPID:
   ```bash
   node -e "const w=require('./api/_lib/webpush'); console.log(JSON.stringify(w.generateVapidKeyPair(), null, 2));"
   ```
3. Cadastrar as variáveis listadas em `.env.example` na Vercel.
4. Executar o pacote `C:\Users\sonyv\OpenBot\Shared\alm-ai-t3code-asaas-pack.md` no t3 code (planos no Asaas + checkout Pix + webhook).
5. Fazer merge de `feat/lp-v6-sala-controle` em `main` e publicar na Vercel.
