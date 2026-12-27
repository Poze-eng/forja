# 🤝 FORJA — Programa de Afiliados (documento único)

> **Plano histórico:** o programa está desativado na configuração atual. As descrições de implementação, valores e regras abaixo precisam de verificação técnica e comercial antes de uso; não execute o SQL de exemplo em produção sem revisão e backup.
> Este documento substitui e unifica os antigos `AFFILIATES.md` e `AFFILIATE_PROGRAM.md` (arquivados em `docs/_arquivo/`).

---

## 1. O modelo

Duas frentes, comissões diferentes:

### 1.1 Personal Trainer (B2B2C) — motor principal
- **Comissão: 65%** do valor líquido de cada cobrança do aluno, **enquanto ele estiver ativo** (assinatura paga + 1 treino nos últimos 30 dias)
- Aluno entra pelo link do personal (`?ref=CODIGO`) **ou** é cadastrado por ele no painel `?app=personal`
- Pagamento mensal: cálculo dia 5 → relatório dia 10 → PIX dia 15

### 1.2 Influenciadores / Criadores — via cupom
- **Comissão configurável por cupom** (sugestão: 30% no 1º mês, 15% recorrente, por 12 meses)
- Tracking pelo **Cupom do Stripe** (não depende de cookie/link)
- Criador recebe cupom próprio (ex.: `MARCA10`) + link com cupom aplicado

### Regras de ouro
- Comissão sempre sobre o **valor líquido** (após taxa Stripe ~4,99% + R$ 0,39)
- Cancelamento → comissão para no próximo ciclo · Reembolso → estorno
- Sem auto-indicação · em conflito de atribuição (link de A, cupom de B), **vence o mais recente**
- Payout mínimo: R$ 100 (`config/app-config.js → affiliates.payoutMinBRL`) com nota fiscal

---

## 2. O que já está implementado ✅

| Peça | Status |
|---|---|
| Captura do link `?ref=CODIGO` no app | ✅ **Funcionando** — o código é gravado no dispositivo por 30 dias (`affiliates.cookieDays`) e vinculado ao usuário no primeiro cadastro/login (`referredBy`) |
| Convites de Personal via `#/admin → Convites` | ✅ Funcionando (gera link `?invite=CODIGO`, promove a Personal no primeiro acesso) |
| Painel do Personal (`?app=personal`) | ✅ Estrutura pronta |
| Config do programa em `config/app-config.js` | ✅ `affiliates.enabled / commissionPercent / cookieDays / payoutMinBRL` |

## 3. O que falta (entra com o Supabase) ⏳

Quando o backend estiver ativo (Fase 3 do `COMECE_AQUI.md`), rodar este SQL no *SQL Editor* do Supabase:

```sql
create table affiliates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  code text unique not null,              -- ex: "JOAO123"
  kind text check (kind in ('personal','creator')) not null,
  commission_percent int not null,
  stripe_coupon_id text,                  -- só criadores
  active boolean default true,
  created_at timestamptz default now()
);

create table affiliate_referrals (
  id uuid primary key default gen_random_uuid(),
  affiliate_id uuid references affiliates(id),
  referred_user_id uuid references profiles(id),
  source text,                            -- "link" | "coupon" | "manual"
  created_at timestamptz default now(),
  first_paid_at timestamptz,
  total_paid_brl numeric default 0
);

create table affiliate_payouts (
  id uuid primary key default gen_random_uuid(),
  affiliate_id uuid references affiliates(id),
  period_start date, period_end date,
  amount_brl numeric,
  status text check (status in ('pending','paid','reversed')),
  paid_at timestamptz
);
```

Depois: ligar `ForjaConfig.affiliates.enabled = true` e conectar o `stripe-webhook` para atualizar `total_paid_brl` a cada `invoice.paid`.

---

## 4. Como operar nos primeiros 90 dias (sem esperar automação)

Não espere a automação para começar. Operação manual enxuta:

1. **Cadastre os primeiros personais** pelo `#/admin → Convites` (meta do beta: 3–5 personais)
2. **Cada um recebe seu código** e compartilha `https://seu-app.com/?ref=CODIGO`
3. **Acompanhe as indicações** no painel admin (aba Usuários — o vínculo `referredBy` fica no perfil)
4. **Pague manualmente via PIX** no dia 15, calculando 65% do líquido das assinaturas ativas indicadas — uma planilha simples resolve até ~50 afiliados
5. Use os scripts prontos: `NEGOCIACAO_PERSONAIS.md`, `NEGOCIACAO_INFLUENCERS.md`, `WHATSAPP_PARTNERSHIP_TEMPLATE.md`

---

## 5. KPIs do programa

- **CAC via afiliados** = comissões pagas ÷ novos pagantes indicados (meta: LTV/CAC ≥ 3x)
- **Conversão do link** = pagantes ÷ cadastros vindos de `?ref=`
- **Aderência** dos indicados vs orgânicos (retenção 30d)
- **Top 10** afiliados por receita gerada

## 6. Fiscal / jurídico (resumo)

- Comissão = prestação de serviço: pedir NF para payout ≥ R$ 100; reter IRRF quando aplicável (PF)
- Programa pode mudar com 30 dias de aviso; direito de auditar indicações suspeitas
- Contratos-modelo prontos nos documentos de negociação desta pasta
