# ALM AI · Landing Page (v3)

Landing page oficial da **ALM AI** (`++ BY HUB ALMEIDA`) na identidade **Milênio · Caminho 04**, pronta para deploy na **Vercel** com trackeamento avançado **Meta Pixel + Conversions API (CAPI)**.

## Arquitetura de Arquivos & Performance

- `index.html`: HTML com CSS crítico inline (zero round-trip extra de CSS bloqueante no 1º acesso mobile), `preconnect`/`dns-prefetch` para `almai.hubalmeida.com.br`, `connect.facebook.net`, `www.facebook.com`, `fonts.googleapis.com` e `fonts.gstatic.com`.
- `app.js`: interatividade e trackeamento extraídos e carregados com `defer` + cache de borda/navegador.
- Google Fonts (`Archivo` e `Space Mono`, sem `IBM Plex Sans` não utilizada) carregadas de forma **não bloqueante** (`preload` + `media="print" onload="this.media='all'"` + fallback `<noscript>`).

## Arquitetura de Trackeamento (Alinhada com Mídia)

- **Meta Pixel ID:** `4396005223955499`
- **Deduplicação Browser + Server:** todos os eventos duplos (`PageView`, `ViewContent`, `SignupStart`) geram um `UUID` único (`crypto.randomUUID()`) por ocorrência, enviado simultaneamente em `fbq(..., { eventID })` e `POST /api/meta-capi` (`event_id`).
- **Eventos disparados na LP:**
  - `PageView` *(Pixel + CAPI)*: no carregamento da página.
  - `ViewContent` *(Pixel + CAPI)*: quando a seção `#planos` entra na viewport (mobile-safe com `IntersectionObserver` + fallback de rolagem, uma vez por sessão de página), com `content_ids: ["alm_ai_lite", "alm_ai_plus", "alm_ai_max"]`.
  - `SignupStart` *(Pixel custom + CAPI)*: no clique em qualquer CTA para `/checkout`, levando `plan`, `content_name`, `content_ids`, `plan_monthly_price` e `cta_location` (sem `value` prematuro).
  - `TimeOnPage`, `ScrollDepth`, `ButtonClick`, `SimulatorStart`, `SimulatorComplete`, `FAQOpen`, `WorkModuleSelect` *(Pixel custom)*: sinais de engajamento comportamental sem dados pessoais.
- **Persistência de atribuição e repasse cross-domain:**
  - Captura `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`, `fbclid` e `plan`, salvando primeiro toque e último toque por 90 dias em `localStorage`.
  - Decora automaticamente os links de `https://almai.hubalmeida.com.br/checkout` com UTMs, `fbclid`, `fbp`, `fbc`, `alm_sid` e `plan=lite|plus|max`.
- **Eventos que pertencem ao App (`almai.hubalmeida.com.br`):**
  - `Lead` (cadastro concluído), `InitiateCheckout` (entrada no pagamento em `BRL`) e `Purchase` (deduplicado entre Pixel e CAPI/webhook confirmado do Asaas em `BRL` com Advanced Matching SHA-256).

## Google Analytics 4 (GA4) e Microsoft Clarity

Como esta landing page é HTML estático (sem build-time env injection `NEXT_PUBLIC_*` / `VITE_*`), os hooks de GA4 e Clarity já estão prontos em `index.html`, no objeto `window.ALM_ANALYTICS_CONFIG`:

```js
window.ALM_ANALYTICS_CONFIG = {
  metaPixelId: '4396005223955499',
  ga4MeasurementId: '', // Preencher com ID do GA4 (ex.: 'G-XXXXXXXXXX')
  clarityProjectId: ''  // Preencher com Project ID do Microsoft Clarity
};
```

Ao preencher qualquer um dos dois campos e fazer deploy, o `app.js` carrega os scripts automaticamente de forma assíncrona e envia os eventos `view_plans`, `signup_start`, `lp_session_summary` e interações da LP.

## Variáveis de Ambiente na Vercel (Server-side `/api/meta-capi`)

Configure exclusivamente como Environment Variables na Vercel (nunca no código-fonte):

| Variável | Obrigatória | Descrição |
|---|---|---|
| `META_CAPI_ACCESS_TOKEN` | Sim | Token da API de Conversões do Meta (segredo server-side) |
| `META_PIXEL_ID` | Opcional | ID do Pixel (padrão `4396005223955499`) |
| `META_GRAPH_API_VERSION` | Opcional | Versão da Graph API (padrão `v22.0`) |
| `META_TEST_EVENT_CODE` | Apenas teste | Código do Events Manager Test Events (remover em produção) |
