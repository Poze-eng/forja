# 🚀 FORJA — Deploy e Publicação (passo a passo)

> Objetivo: sair do ZIP para um app público funcionando, **sem programar**. Tempo total estimado: 3–4h, pode dividir em dias.
> Pré-requisito: ter rodado a Fase 1 do `COMECE_AQUI.md` (app funcionando local).
>
> RC2.9 publicada no Netlify em 2026-10-15 (`https://fitforja.netlify.app`, deploy final `6ad0e6f0759f55d7174b9ceb`). Migrations 006 e 007 e Edge Function `admin-dashboard` estão aplicadas no Supabase. O ZIP de release deve usar `/` nos caminhos internos; a publicação final foi verificada com todos os 40 scripts HTTP 200. O checkout abriu, mas não exibiu indicação de modo TEST; não finalize compras até confirmar as chaves Stripe. O email de boas-vindas falhou com HTTP 502 e segue pendente, assim como QA em dispositivos físicos.
>
> Em 2026-12-27, as alterações aditivas das migrations 004 e 012 foram executadas via SQL no projeto vinculado e o cache PostgREST foi atualizado. A execução manual não registra automaticamente essas migrations no histórico do Supabase; confira o histórico antes de executar `supabase db push`.

---

## Etapa 1 — Hospedar o app (30 min) · gratuito

O FORJA é um site estático (sem build). Qualquer hospedagem estática serve.

### Opção A — Netlify (mais fácil, recomendada)
1. Crie conta em [netlify.com](https://netlify.com) (grátis)
2. No painel, arraste a **pasta inteira do projeto** para a área "Deploy"
3. Pronto: você recebe uma URL tipo `forja.netlify.app`
4. (Opcional) Em *Domain settings*, conecte um domínio próprio (ex.: `app.forja.app`, ~R$ 40/ano)

### Opção B — Vercel
1. Conta em [vercel.com](https://vercel.com) → *Add New Project* → importar pasta (via CLI `npx vercel` ou GitHub)

### Opção C — GitHub Pages / Cloudflare Pages
Funciona igual: aponte para a raiz do repositório. Sem configuração de build.

> ⚠️ **Depois de cada alteração em `config/app-config.js`, refaça o deploy** (arraste a pasta de novo no Netlify).
>
> Ao enviar um ZIP manualmente, confirme que os caminhos internos usam `/` (por exemplo, `src/ui/styles.css`); ZIPs com `\` podem publicar o HTML enquanto deixam os assets inacessíveis.

---

## Etapa 2 — Backend Supabase (1–2h) · gratuito para começar

1. Crie conta em [supabase.com](https://supabase.com) → *New Project* (região: São Paulo, se disponível)
2. **Rodar as migrations** no painel Supabase → *SQL Editor* → cole e execute, **nesta ordem**:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_pro_schema.sql`
   - `supabase/migrations/003_usage_billing_rpc.sql`
   - `supabase/migrations/004_profile_photo_and_plan_key.sql` (RC2; adiciona persistência da foto e da variante do plano). Faça backup e confirme que 001–003 já foram aplicadas antes de executar.
   - `supabase/migrations/005_welcome_email_deliveries.sql` (tabela de idempotência dos emails; já aplicada no projeto atual).
   - `supabase/migrations/006_profile_goals.sql` (RC2.8; persiste objetivos múltiplos; confirmada aplicada em 2026-10-15. A migration 005 não deve ser substituída por este arquivo).
   - `supabase/migrations/007_admin_entitlements.sql` (aplicada em 2026-10-15; habilita limites PRO+ sem cobrança para emails na allowlist privada. As funções de quota só podem ser chamadas por usuários autenticados; o helper interno não é diretamente acessível. Para alterar a allowlist, use somente acesso `service_role`).
3. **Pegar as chaves**: *Project Settings → API* → copie `Project URL` e `anon public key`
4. **Conectar o app**: edite `config/app-config.js`:
   ```js
   mode: "supabase",
   supabase: { url: "https://SEU-PROJETO.supabase.co", anonKey: "cole_a_anon_key" },
   ```
5. **Configurar Auth**: *Authentication → URL Configuration* → coloque a URL do seu app (Netlify) em *Site URL* e em *Redirect URLs*. A recuperação de senha redireciona para a raiz do domínio publicado; inclua a URL exata, por exemplo `https://seu-app.netlify.app/`, na allowlist.
6. **Subir as edge functions** (precisa do [Supabase CLI](https://supabase.com/docs/guides/cli)):
   ```bash
   supabase login
   supabase link --project-ref SEU-PROJECT-REF
   supabase functions deploy   # publica as Edge Functions de supabase/functions/
   ```
   Para o painel global, `ADMIN_EMAILS` já está configurado e `admin-dashboard` foi publicada em 2026-10-15. Ela valida o JWT e a allowlist no servidor antes de consultar dados com service-role; nunca relaxe RLS nem coloque essa chave no app.
7. **Configurar os segredos das functions** (*Edge Functions → Secrets* ou `supabase secrets set`):
   veja a lista completa no `.env.example` da raiz — `OPENAI_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY`, `WELCOME_FROM_EMAIL`, `WELCOME_APP_URL` e `CRON_SECRET`. Defina também `ADMIN_EMAILS` no Supabase para o painel seguro. `weekly-report` não executa sem `CRON_SECRET`.
8. Refaça o deploy do app (Etapa 1) com a config nova. A RC2 já usa `mode: "supabase"` e força esse modo em hosts públicos; teste o simulador local apenas em `localhost` com `?mode=local`.

> Sem a `OPENAI_API_KEY` o app continua funcionando: a geração de plano usa o **simulador local** automaticamente (fallback já embutido).

---

## Etapa 3 — Pagamentos Stripe (1h) · pode começar em modo teste

Guia detalhado: **`docs/TECNICO/STRIPE_SETUP.md`**. Resumo:
1. Conta em [stripe.com](https://stripe.com) (modo *test* primeiro)
2. Criar 4 produtos: PRO Mensal R$ 29,90 · PRO Anual R$ 249 · PRO+ Mensal R$ 59,90 · PRO+ Anual R$ 499
3. Colar os 4 `priceId` em `config/app-config.js` → `billing.plans`
4. Webhook: *Developers → Webhooks* → endpoint `https://SEU-PROJETO.supabase.co/functions/v1/stripe-webhook`, eventos `customer.subscription.*` e `invoice.paid` → copiar o *signing secret* para `STRIPE_WEBHOOK_SECRET`
5. Testar uma compra com o cartão de teste `4242 4242 4242 4242`
6. Quando estiver confortável: repetir em modo *live*

---

## Etapa 4 — Validação final antes do beta

Rode **`docs/OPERACAO/QA_CHECKLIST.md`** no celular (iPhone e/ou Android) e no desktop:
- [ ] Criar conta nova pelo link público
- [ ] Onboarding completo em < 3 min
- [ ] Gerar plano, iniciar e finalizar um treino
- [ ] Instalar como PWA (Adicionar à tela inicial)
- [ ] Acessar `#/admin` com seu usuário admin
- [ ] Compra teste no Stripe muda o plano do usuário

---

## Etapa 5 (depois do beta) — Lojas de app

O projeto já é Capacitor-ready (`capacitor.config.json`). Quando o beta validar:
```bash
npm install
npm run cap:init && npm run cap:add:android   # e cap:add:ios num Mac
npm run cap:sync
```
Play Store: taxa única US$ 25 · App Store: US$ 99/ano. Detalhes no `docs/CRESCIMENTO/LAUNCH_PLAN.md` (Fase 3).

---

## 🔧 Problemas comuns

| Sintoma | Causa provável | Solução |
|---|---|---|
| Tela branca após deploy | Service worker antigo | Cmd+Shift+R (desktop) / reinstalar PWA |
| Login não funciona | `mode` ainda em `"local"` ou Redirect URL errada | Etapa 2, itens 4 e 5 |
| Compra não muda o plano | Webhook não configurado | Etapa 3, item 4 |
| IA não gera plano | Sem `OPENAI_API_KEY` | Normal: simulador local assume. Só configure quando quiser IA real |
