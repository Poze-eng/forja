# FORJA — Arquitetura do Personal Trainer

**Versão:** 1.2.0 Launch Ready
**Tipo:** Documento de Recomendação Arquitetural

---

## Resumo executivo

A Spec V1.2.0 pediu avaliação de **3 opções** para Personal Trainer:

| Opção | Descrição |
|-------|-----------|
| A | Login separado (auth próprio, app próprio) |
| B | Role validada (mesmo app, `user.role === "personal"`) |
| C | Plano Personal (tier especial) |

**Recomendação: OPÇÃO B + OPÇÃO C combinadas**, em duas fases.

- **Fase 1 (V1.2.0 — atual):** Role validada (já implementada).
- **Fase 2 (V1.3.0):** Tier "PERSONAL" no Stripe que ativa funcionalidades extras + comissão de afiliados.

---

## Análise das três opções

### Opção A — Login separado

**Prós:**
- Total isolamento (app diferente, marca diferente)
- Pode lançar como "FORJA Coach" sem confundir aluno

**Contras:**
- 2× custo de manutenção (2 frontends, 2 deploys, 2 onboardings)
- Difícil para personal que **também treina** (precisa 2 contas)
- Time-to-market: 4-6 semanas
- Dilui a marca

**Veredito:** ❌ **Rejeitada.** Custo > benefício para o estágio atual do produto.

### Opção B — Role validada (atual)

Cada usuário tem um campo `role` que pode ser `"athlete"`, `"personal"` ou `"admin"`. O mesmo email/login dá acesso a interfaces diferentes.

**Prós:**
- Já implementada (V1.1.1 P6)
- Personal pode treinar como aluno na mesma conta
- Manutenção unificada
- Time-to-market: zero

**Contras:**
- Personal não tem visualizações ricas (painel atual é mínimo)
- Sem monetização específica
- Pode confundir UX se aluno virar personal por engano

**Veredito:** ✅ **Manter como base.**

### Opção C — Plano Personal (tier)

Personal Trainer vira **um tier comercial** ao lado de FREE/PRO/PRO+. Ao assinar:
- Role é setada automaticamente para `"personal"`
- Desbloqueia painel completo (até X alunos, comentários, planos compartilhados)
- Entra no programa de afiliados (65% por aluno ativo — ver `docs/AFFILIATES.md`)

**Prós:**
- Monetização direta do personal
- Cria canal de aquisição (afiliados)
- Personal vira **distribuidor de FREE→PRO** dos alunos dele

**Contras:**
- Precisa schema de relacionamentos (personal ↔ alunos)
- Edge cases (personal cancela mid-plan)

**Veredito:** ✅ **Implementar em V1.3.0.**

---

## Arquitetura recomendada (combinada)

```
┌───────────────────────────────────────────────────┐
│ AUTH: Supabase Auth (único)                       │
│ - user.role: "athlete" | "personal" | "admin"     │
│ - user.tier: "free" | "pro" | "pro_plus" | "personal" │
└───────────────────────────────────────────────────┘
                       │
        ┌──────────────┴───────────────┐
        ▼                              ▼
┌─────────────────┐          ┌────────────────────┐
│ APP ALUNO        │         │ PAINEL PERSONAL     │
│ (mobile-first)   │         │ (?app=personal)     │
│                  │         │                     │
│ Rotas: /         │         │ Rotas: /students    │
│   /workout       │         │   /students/:id     │
│   /progress      │         │   /comments         │
│   /calendar      │         │   /commission       │
│ etc.             │         │                     │
└─────────────────┘          └────────────────────┘
```

### Schema Supabase necessário (migration 005)

```sql
-- Relacionamento personal ↔ aluno
CREATE TABLE personal_clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  personal_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  athlete_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  status TEXT CHECK (status IN ('pending','active','paused','ended')) DEFAULT 'pending',
  invited_at TIMESTAMPTZ DEFAULT NOW(),
  accepted_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  notes TEXT,
  UNIQUE (personal_id, athlete_id)
);

CREATE INDEX idx_pc_personal ON personal_clients(personal_id);
CREATE INDEX idx_pc_athlete ON personal_clients(athlete_id);

ALTER TABLE personal_clients ENABLE ROW LEVEL SECURITY;

-- Personal vê seus próprios alunos
CREATE POLICY "Personal sees own clients" ON personal_clients
  FOR SELECT USING (auth.uid() = personal_id);

-- Aluno vê seus próprios vínculos
CREATE POLICY "Athlete sees own personals" ON personal_clients
  FOR SELECT USING (auth.uid() = athlete_id);

-- Apenas personal cria convite
CREATE POLICY "Personal invites" ON personal_clients
  FOR INSERT WITH CHECK (auth.uid() = personal_id);

-- Comentários do personal nos treinos
CREATE TABLE personal_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  personal_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  athlete_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  session_id UUID REFERENCES workout_sessions(id) ON DELETE CASCADE,
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  read_at TIMESTAMPTZ
);

ALTER TABLE personal_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Both sides see comments" ON personal_comments
  USING (auth.uid() = personal_id OR auth.uid() = athlete_id);

-- Tier personal incluído em profiles.tier (existente)
-- Adicionar config em ForjaConfig.tiers.personal
```

### ForjaConfig.tiers.personal

```js
personal: {
  label: "PERSONAL",
  price: "R$ 99,90/mês",
  maxWorkoutsPerWeek: 999,
  aiGenerationsPerWeek: 10,        // Para o personal usar com cada aluno
  aiChatsPerDay: 50,
  historyDays: 9999,
  progressiveOverloadAI: true,
  bodyMetrics: true,
  exportData: true,
  maxClients: 50,                  // Até 50 alunos
  affiliateCommission: 65,         // 65% de cada PRO/PRO+ indicado
  perks: [
    "Tudo do PRO+",
    "Até 50 alunos vinculados",
    "Painel de acompanhamento ao vivo",
    "Comentários em treinos dos alunos",
    "Planos compartilhados (cria 1x, atribui a vários)",
    "65% de comissão por aluno PRO/PRO+ ativo",
    "Suporte prioritário (WhatsApp)",
  ],
},
```

---

## Fluxo de convite (UX)

### Personal convida aluno

```
1. Personal cria conta normal → ativa tier PERSONAL via billing.
2. role auto-set para "personal".
3. Em #/personal/students → "Convidar aluno".
4. Insere email do aluno.
5. Backend:
   - Se email existe: cria personal_clients(status='pending').
   - Se email não existe: gera convite com token magic link.
6. Aluno recebe email/notificação.
7. Aluno aceita → personal_clients.status = 'active'.
8. Personal passa a ver:
   - Profile e plano do aluno
   - Histórico de treinos
   - Métricas corporais
   - Pode comentar em sessões
```

### Aluno convida personal (V1.4.0+)

Mesmo fluxo invertido. Aluno paga PRO normal e adiciona um personal opcional.

---

## Comissionamento (V1.3.0)

Já documentado em `docs/AFFILIATES.md`. Resumo:

- Personal indica aluno → aluno assina PRO/PRO+
- Personal ganha **65% do valor mensal** enquanto o aluno mantém ativo
- Pagamento via Pix mensal acima de R$ 100 acumulados
- Antifraude: alunos devem treinar ≥ 4x no primeiro mês para validar comissão

---

## Métricas para acompanhar (Personal product)

| Métrica | Meta inicial |
|---------|--------------|
| % de personals que convidam ≥ 1 aluno em 14 dias | > 50% |
| Aceitação de convite | > 60% |
| Comentários por personal/semana | > 5 |
| Retenção 30d (personal) | > 70% |
| Comissão média/personal/mês | > R$ 200 |

---

## Decisão final

| Fase | Quando | O que entra |
|------|--------|-------------|
| **V1.2.0 (atual)** | Já | Role validada, painel personal demo |
| **V1.3.0** | Q3/2026 | Tier PERSONAL no Stripe + schema personal_clients + convite básico |
| **V1.4.0** | Q4/2026 | Comentários, planos compartilhados, comissão automatizada |
| **V2.0** | 2027 | App nativo separado (Capacitor) com push dedicado pra personal |

---

**Última atualização:** V1.2.0 — junho/2026
