# FORJA — Programa de Afiliados

> Documento de arquitetura. Esta versão (v1.1.1) **prepara a base** mas o programa **não está ativo**. Para ligar, troque `ForjaConfig.affiliates.enabled = true` em `config/app-config.js` depois de implementar o backend descrito abaixo.

---

## 1. Modelo do programa

O FORJA tem duas frentes de afiliação, com lógica e comissão diferentes:

### 1.1 Personal Trainer (B2B2C)
- **Comissão:** 65% do valor pago pelo aluno enquanto ele estiver ativo.
- **Critério de "ativo":** aluno com assinatura paga (qualquer tier ≥ PRO) e pelo menos 1 treino registrado nos últimos 30 dias.
- **Período de tracking:** vitalício, enquanto o aluno mantiver a assinatura e o personal tiver conta ativa.
- **Atribuição:** aluno entrou via link único do personal (`/?ref=<personal_code>`) OU foi cadastrado diretamente pelo personal no painel `?app=personal`.

### 1.2 Influenciadores / Criadores (cupons)
- **Comissão:** percentual configurável (sugestão inicial: 30% no primeiro mês, 15% recorrente — ajustável por cupom).
- **Critério:** assinatura paga usando o cupom do criador no checkout do Stripe.
- **Tracking:** baseado no Stripe Coupon ID (não precisa de cookie). Quem usou o cupom já fica vinculado ao criador.
- **Período:** 12 meses por padrão, configurável.

---

## 2. Arquitetura técnica

### 2.1 Tabela `affiliates` (sugerida, não criada nesta versão)
```sql
create table affiliates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  code text unique not null,              -- ex: "JOAO123"
  kind text check (kind in ('personal','creator')) not null,
  commission_percent int not null,        -- 65 para personais, variável para criadores
  stripe_coupon_id text,                  -- só para criadores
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
  period_start date,
  period_end date,
  amount_brl numeric,
  status text check (status in ('pending','paid','reversed')),
  paid_at timestamptz
);
```

### 2.2 Fluxo de atribuição

1. Personal compartilha `https://app.forja.app/?ref=JOAO123`
2. Front lê `?ref=` e grava em `localStorage` (`forja:ref`, expira em 30d — configurável em `ForjaConfig.affiliates.cookieDays`).
3. Usuário cria conta → ao confirmar email, front envia `ref` para backend, que registra em `affiliate_referrals`.
4. Quando Stripe webhook dispara `invoice.paid`, RPC atualiza `total_paid_brl` na linha de `affiliate_referrals`.
5. Job mensal (Edge Function) gera `affiliate_payouts` agregando todos os referrals ativos do affiliate no período.

### 2.3 Telas envolvidas (mock no painel personal)

- **Personal panel → Financeiro** (`?app=personal`): mostra MRR de comissões, alunos ativos, payouts pendentes.
- **Settings do affiliate:** botão "Compartilhar meu link" que copia `https://app.forja.app/?ref=<code>`.
- **Admin panel → Financeiro:** visão consolidada de todos os afiliados.

---

## 3. Regras antifraude (a implementar)

- **Auto-referência:** affiliate não pode se referenciar (validação no insert).
- **Trocas de plano:** comissão recalcula proporcionalmente em downgrade/upgrade.
- **Refund / chargeback:** marca `affiliate_referrals.status = 'reversed'` e estorna do próximo payout.
- **Múltiplas atribuições:** se um usuário entra primeiro pelo link de A e depois usa cupom de B, **vence o cupom** (atribuição mais recente paga). Documentar isso no termo de uso.

---

## 4. Implementação faseada

| Fase | Entregável | Estimativa |
|------|------------|------------|
| 1 | Tabelas + RLS + RPC `register_referral`, `compute_monthly_payouts` | 3 dias |
| 2 | UI no painel personal (link, dashboard de alunos referidos) | 2 dias |
| 3 | Integração com Stripe Coupons (criação automática para criadores) | 2 dias |
| 4 | Job mensal de payout (Edge Function + relatório por email) | 1 dia |
| 5 | Termos de uso + politicas antifraude | 1 dia |

**Total estimado:** ~9 dias de engenharia + jurídico.

---

## 5. KPIs

- **CAC via afiliados** = total pago em comissões / novos pagantes vindos de afiliados
- **LTV / CAC ratio** alvo: ≥ 3x
- **Conversão do link** = pagantes / cliques no link de affiliate
- **Aderência do aluno referido vs orgânico** (comparar W4 retention)

---

## 6. Considerações fiscais

Comissões pagas a personais e criadores são **prestação de serviço** (PJ ou autônomo). Recomendado:
- Solicitar nota fiscal para qualquer payout ≥ R$ 100,00 (`ForjaConfig.affiliates.payoutMinBRL`).
- Reter IRRF quando aplicável (afiliados PF, conforme tabela vigente).
- Manter contrato escrito (`docs/NEGOCIACAO_PERSONAIS.md` e `docs/NEGOCIACAO_INFLUENCERS.md`).

---

*Versão deste documento: v1.0 — preparado em V1.1.1-p3.*
