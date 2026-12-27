# 🚀 FORJA - LANÇAMENTO 2027 — Deploy e publicação

> Em 27/12/2026, os principais arquivos da base RC2.14 com a correção de onboarding `cdb45e0` foram conferidos em `https://fitforja.netlify.app`. O nome e a organização **FORJA - LANÇAMENTO 2027** são locais até o próximo deploy.
>
> No projeto Supabase vinculado, o histórico remoto lista 001–011. As colunas da 004 e 012 foram conferidas em 27/12/2026; a 012 foi executada manualmente e **não está registrada no histórico**. Reconcilie o histórico com cuidado antes de executar `supabase db push`; não considere as migrations pendentes como não aplicadas apenas pelo número.
>
> O site estar no ar não confirma que checkout, emails, acesso administrativo ou fluxos autenticados funcionem. Valide o checklist e não faça compra de teste enquanto o modo Stripe não estiver confirmado.

---

## Etapa 1 — Publicar atualização

O FORJA é um site estático (sem build). O projeto existente no Netlify chama-se `fitforja`.

1. Na raiz do projeto, execute `npm run test:onboarding`, `npm run test:onboarding-profile` e `npm run test:muscle-avatar`.
2. Execute `npm run package:release`. O comando cria uma nova pasta e um ZIP em `dist/` sem substituir pacotes anteriores. Ele inclui somente o frontend e a configuração pública; não inclui docs, testes, migrations, funções ou ambientes locais.
3. No [painel de deploys do projeto](https://app.netlify.com/projects/fitforja/deploys), envie o ZIP gerado para o projeto existente e aguarde **Published**.
4. Confira `https://fitforja.netlify.app`, o onboarding, os scripts e o Service Worker. Para um navegador instalado, atualize-o e confira também o comportamento offline.

Arquivos antigos em `dist/` são pacotes de versões anteriores; não os use para publicar a versão atual. Preserve-os até confirmar que já existe backup suficiente. O comando recusa arquivos ocultos, chaves e bancos locais dentro de `src/` ou `public/`, em vez de incluí-los acidentalmente.

### Hospedagem alternativa

#### Vercel
1. Conta em [vercel.com](https://vercel.com) → *Add New Project* → importar pasta (via CLI `npx vercel` ou GitHub)

#### GitHub Pages / Cloudflare Pages
Funciona igual: aponte para a raiz do repositório. Sem configuração de build.

> ⚠️ **Depois de cada alteração em `config/app-config.js`, gere um novo pacote e refaça o deploy** (Etapa 1).
>
> Ao enviar um ZIP manualmente, confirme que os caminhos internos usam `/` (por exemplo, `src/ui/styles.css`); ZIPs com `\` podem publicar o HTML enquanto deixam os assets inacessíveis.

---

## Etapa 2 — Backend Supabase (1–2h) · gratuito para começar

1. Crie conta em [supabase.com](https://supabase.com) → *New Project* (região: São Paulo, se disponível)
2. **Somente para um banco novo**, avalie as migrations em ordem. No projeto existente, siga a nota de histórico acima e não repita a configuração às cegas:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_pro_schema.sql`
   - `supabase/migrations/003_usage_billing_rpc.sql`
   - `supabase/migrations/004_profile_photo_and_plan_key.sql` (RC2; adiciona persistência da foto e da variante do plano). Faça backup e confirme que 001–003 já foram aplicadas antes de executar.
   - `supabase/migrations/005_welcome_email_deliveries.sql` (tabela de idempotência dos emails; já aplicada no projeto atual).
   - `supabase/migrations/006_profile_goals.sql` (RC2.8; persiste objetivos múltiplos; confirmada aplicada em 2026-10-15. A migration 005 não deve ser substituída por este arquivo).
   - `supabase/migrations/007_admin_entitlements.sql` (aplicada em 2026-10-15; habilita limites PRO+ sem cobrança para emails na allowlist privada. As funções de quota só podem ser chamadas por usuários autenticados; o helper interno não é diretamente acessível. Para alterar a allowlist, use somente acesso `service_role`).
   - `supabase/migrations/008_plan_exemptions_nutrition_setup.sql` a `011_require_verified_admin_emails.sql` (constam no histórico remoto).
   - `supabase/migrations/012_onboarding_profile_details.sql` (colunas presentes após execução manual; não registrada no histórico remoto em 27/12/2026).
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
   supabase functions deploy NOME_DA_FUNCAO   # publique apenas após revisão e QA
   ```
   Para o painel global, `ADMIN_EMAILS` já está configurado e `admin-dashboard` foi publicada em 2026-10-15. Ela valida o JWT e a allowlist no servidor antes de consultar dados com service-role; nunca relaxe RLS nem coloque essa chave no app.
7. **Configurar os segredos das functions** (*Edge Functions → Secrets* ou `supabase secrets set`):
   veja a lista completa no `.env.example` da raiz — `OPENAI_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY`, `WELCOME_FROM_EMAIL`, `WELCOME_APP_URL` e `CRON_SECRET`. Defina também `ADMIN_EMAILS` no Supabase para o painel seguro. `weekly-report` não executa sem `CRON_SECRET`.
8. Refaça o deploy do app (Etapa 1) com a config nova. A RC2 já usa `mode: "supabase"` e força esse modo em hosts públicos; teste o simulador local apenas em `localhost` com `?mode=local`.

> Quando o servidor informar que a integração de IA não está configurada ou disponível, pode ser usado o simulador local. Falhas de geração não devem ser apresentadas como sucesso; valide o comportamento com conta de QA.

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
