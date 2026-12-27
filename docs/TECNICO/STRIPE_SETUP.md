# FORJA — Configuração do Stripe (P1)

> Guia histórico de integração: confirme a configuração e os preços atuais antes de usar. Teste primeiro com chaves e produtos de teste; nunca publique secrets no frontend ou em documentação.

## 1. Onde inserir as chaves

### Frontend (`config/app-config.js`)
```js
billing: {
  provider: "stripe",
  publicKey: "pk_live_...",          // chave PÚBLICA do Stripe
  portalUrl: "",                      // (opcional) URL fixa do portal
  plans: {
    pro_monthly:     { priceId: "price_xxx", display: "PRO Mensal",   amount: "R$ 29,90/mês", tier: "pro" },
    pro_yearly:      { priceId: "price_xxx", display: "PRO Anual",    amount: "R$ 249/ano",   tier: "pro" },
    pro_plus_monthly:{ priceId: "price_xxx", display: "PRO+ Mensal",  amount: "R$ 59,90/mês", tier: "pro_plus" },
    pro_plus_yearly: { priceId: "price_xxx", display: "PRO+ Anual",   amount: "R$ 499/ano",   tier: "pro_plus" },
  }
}
```

### Edge Functions (Supabase → Project Settings → Edge Functions → Secrets)
- `STRIPE_SECRET_KEY` = `sk_live_...`
- `STRIPE_WEBHOOK_SECRET` = `whsec_...` (obtido ao criar webhook)
- `APP_BASE_URL` = `https://app.forja.app` (para success/cancel URLs)
- `SUPABASE_SERVICE_ROLE_KEY` = chave service_role (NUNCA no frontend)
- `SUPABASE_URL` = URL do projeto

## 2. Criar os 4 Prices no Stripe Dashboard

1. https://dashboard.stripe.com/products → **Add product**
2. Para cada produto (PRO, PRO+), crie 2 prices:
   - **Mensal**: R$ 29,90 (PRO) / R$ 59,90 (PRO+) — Recurring → Monthly
   - **Anual**: R$ 249 (PRO) / R$ 499 (PRO+) — Recurring → Yearly
3. Copie cada `price_id` para `config/app-config.js`.

## 3. Configurar o Webhook

1. https://dashboard.stripe.com/webhooks → **Add endpoint**
2. URL: `https://SEU-PROJETO.supabase.co/functions/v1/stripe-webhook`
3. Eventos:
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `checkout.session.completed`
4. Copie o `Signing secret` → cole em `STRIPE_WEBHOOK_SECRET` (Supabase Secrets).

## 4. Deploy das Edge Functions

```bash
supabase functions deploy create-checkout-session
supabase functions deploy create-customer-portal
supabase functions deploy stripe-webhook
```

## 5. Como testar

### Modo TEST (sandbox)
- Use chaves `pk_test_...` e `sk_test_...`
- Cartões de teste: https://stripe.com/docs/testing
  - Sucesso: `4242 4242 4242 4242` · qualquer data futura · qualquer CVC
  - Falha: `4000 0000 0000 0002`
- Crie o webhook apontando para `localhost` via `stripe listen --forward-to ...`

### Validar o ciclo completo
1. Login no app → ir em **Planos** → clicar em **Assinar PRO Mensal**.
2. Stripe redireciona para checkout → completar pagamento com cartão de teste.
3. Webhook dispara `checkout.session.completed` + `customer.subscription.created`.
4. Edge Function `stripe-webhook` atualiza `profiles.tier = 'pro'` no Supabase.
5. App recarrega → topbar mostra **PRO**, cota muda, paywall some.

### Validar cancelamento / upgrade / downgrade
- **Cancelar**: ir em **Planos → Gerenciar assinatura** → cancelar no portal → webhook `customer.subscription.deleted` → `tier` volta para `free`.
- **Upgrade PRO → PRO+**: portal Stripe → alterar plano → webhook `customer.subscription.updated` → `tier = 'pro_plus'`.
- **Downgrade**: mesmo fluxo, sentido inverso.
- **Renovação**: automática a cada ciclo; webhook `customer.subscription.updated` atualiza `expires_at`.

## 6. Ir para produção

1. Troque todas as chaves `_test_` por `_live_` no Supabase Secrets e em `app-config.js`.
2. Reconfigure o webhook em modo LIVE (URL idêntica, novo `whsec_`).
3. Faça uma transação real de R$ 1 e estorne para validar.
4. Habilite **Restrições de Stripe Tax** se for cobrar impostos.
5. Ative emails de recibo no Stripe Dashboard → Settings → Customer emails.

## 7. Coluna `profiles.tier` (atualização automática)

A Edge Function `stripe-webhook` faz:
```sql
UPDATE profiles
   SET tier = $1, stripe_customer_id = $2, subscription_expires_at = $3
 WHERE id = $4;
```
Tiers válidos: `'free'`, `'pro'`, `'pro_plus'`.

## 8. Checklist final antes do beta público

- [ ] 4 price IDs reais em `config/app-config.js`
- [ ] Secrets configurados no Supabase
- [ ] Webhook ativo e respondendo 200
- [ ] Teste de assinatura mensal completo (com email recebido)
- [ ] Teste de cancelamento via portal
- [ ] `profiles.tier` muda corretamente no banco
- [ ] CTA do paywall não trava em loading se Stripe demorar
