# ALM AI · Landing Page (v3)

Landing page oficial da **ALM AI** (`++ BY HUB ALMEIDA`) na identidade **Milênio · Caminho 04**, pronta para deploy na **Vercel** com trackeamento avançado **Meta Pixel + Conversions API (CAPI)**.

## Arquitetura de Trackeamento (Alinhada com Mídia)

- **Meta Pixel ID:** `4396005223955499`
- **Deduplicação Browser + Server:** todos os eventos duplos (`PageView`, `ViewContent`, `SignupStart`) geram um `UUID` único (`crypto.randomUUID()`) por ocorrência, enviado simultaneamente em `fbq(..., { eventID })` e `POST /api/meta-capi` (`event_id`).
- **Eventos disparados na LP:**
  - `PageView` *(Pixel + CAPI)*: no carregamento da página.
  - `ViewContent` *(Pixel + CAPI)*: quando a seção `#planos` fica `>= 50%` visível na viewport por `>= 1s` (uma vez por sessão de página), com `content_ids: ["alm_ai_lite", "alm_ai_plus", "alm_ai_max"]`.
  - `SignupStart` *(Pixel custom + CAPI)*: no clique em qualquer CTA para `/signup`, levando `plan`, `content_name`, `content_ids`, `plan_monthly_price` e `cta_location` (sem `value` prematuro).
  - `SimulatorStart`, `SimulatorComplete`, `FAQOpen`, `WorkModuleSelect` *(Pixel custom)*: sinais de engajamento comportamental sem dados pessoais.
- **Persistência de atribuição e repasse cross-domain:**
  - Captura `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`, `fbclid` e `plan`, salvando primeiro toque e último toque por 90 dias em `localStorage`.
  - Decora automaticamente os links de `https://almai.hubalmeida.com.br/signup` com UTMs, `fbclid`, `fbp`, `fbc` reais (quando existirem, sem fabricar cookies) e `plan=lite|plus|max`.
- **Eventos que pertencem ao App (`almai.hubalmeida.com.br` / VYVE CRM):**
  - `Lead` (cadastro concluído), `InitiateCheckout` (entrada no pagamento em `BRL`) e `Purchase` (**CAPI-only** disparado de forma idempotente pelo webhook confirmado do Asaas em `BRL` com Advanced Matching SHA-256).

## Variáveis de Ambiente na Vercel

Configure exclusivamente como Environment Variables na Vercel (nunca no código-fonte):

| Variável | Obrigatória | Descrição |
|---|---|---|
| `META_CAPI_ACCESS_TOKEN` | Sim | Token da API de Conversões do Meta (segredo server-side) |
| `META_PIXEL_ID` | Opcional | ID do Pixel (padrão `4396005223955499`) |
| `META_GRAPH_API_VERSION` | Opcional | Versão da Graph API (padrão `v22.0`) |
| `META_TEST_EVENT_CODE` | Apenas teste | Código do Events Manager Test Events (remover em produção) |
