# FORJA — Plano de Lançamento

**Plano histórico:** preparado para 1.2.0 em junho/2026. Use o checklist operacional atual para o estado de FORJA - LANÇAMENTO 2027; as metas e datas abaixo são propostas, não comprovação de entrega.

---

## Fase 0 — Pre-launch (1 semana)

### Tarefas
- [ ] QA completo via `docs/OPERACAO/QA_CHECKLIST.md` em iPhone, Android e desktop
- [ ] Configurar Supabase de produção (separado do dev)
- [ ] Configurar Stripe modo live (test → live)
- [ ] Configurar Resend para emails transacionais
- [ ] Configurar PostHog (analytics)
- [ ] Build Capacitor + assinar com certificados (iOS dev + Android keystore)
- [x] Subir bundle para Netlify (RC2.5 publicada e verificada em 2026-10-15; deploy de produção)
- [ ] Criar páginas legais: termos, privacidade, contato

---

## Fase 1 — Beta fechado (2 semanas, 30 usuários)

### Aquisição
- Recrutar 30 testers via WhatsApp pessoal (amigos que treinam)
- Cada tester recebe convite + grupo dedicado

### O que validar
- Onboarding sem fricção (target: < 3 min)
- Primeiro treino completo (target: > 60% finalizam)
- Bug-free em todas as telas críticas
- Performance em iPhone XR (modelo "baixo" de referência)
- Sugestões de carga fazem sentido

### Métricas-chave
- D1 retention: > 50%
- D7 retention: > 30%
- Conversão FREE → PRO: > 4% no beta (ainda baixo, normal)
- NPS: > 30

### Critério de saída
✅ Zero bugs P0 abertos · ✅ NPS ≥ 30 · ✅ Top 3 reclamações endereçadas

---

## Fase 2 — Soft launch (4 semanas)

### Aquisição (orgânica)
- Postar no LinkedIn pessoal + grupos de Telegram fitness BR
- Material de afiliados pronto (ver `docs/NEGOCIACAO_PERSONAIS.md` e `NEGOCIACAO_INFLUENCERS.md`)
- 5 micro-influencers (10-50k seguidores) com plano PRO grátis para criar conteúdo

### Metas
| Métrica | Meta soft launch |
|---------|------------------|
| Usuários cadastrados | 500 |
| Treinos finalizados/semana | 800 |
| Conversão para PRO | 5% (25 usuários) |
| MRR | R$ 750 |
| Churn mensal | < 8% |

---

## Fase 3 — Lançamento público (mês 3-4)

### Distribuição
- App Store (iOS) via Capacitor
- Google Play (Android) via Capacitor
- PWA padrão para web

### Aquisição
- Programa de afiliados ativo
- Ads Meta + Google (orçamento inicial R$ 2.000/mês)
- Parcerias com academias locais

### Metas (90 dias pós-launch)

| Marco | Usuários | MRR | ARR | Churn |
|-------|----------|-----|-----|-------|
| **100 usuários** | 100 | R$ 150 | R$ 1.800 | < 10% |
| **500 usuários** | 500 | R$ 750 | R$ 9.000 | < 8% |
| **1.000 usuários** | 1.000 | R$ 1.500 | R$ 18.000 | < 7% |

---

## Fase 4 — Crescimento (mês 6-12)

### Metas

| Marco | Usuários | MRR | ARR | Tier breakdown |
|-------|----------|-----|-----|----------------|
| **5.000 usuários** | 5.000 | R$ 8.500 | R$ 102.000 | 70% FREE · 25% PRO · 5% PRO+ |
| **10.000 usuários** | 10.000 | R$ 18.000 | R$ 216.000 | 65% FREE · 28% PRO · 7% PRO+ |
| **50.000 usuários** | 50.000 | R$ 95.000 | R$ 1.140.000 | 60% FREE · 30% PRO · 10% PRO+ |

### Iniciativas para escalar
1. SEO + content marketing (blog FORJA)
2. Programa de afiliados maduro (1000+ personal trainers)
3. Parcerias com marcas (suplementos, vestuário)
4. Lançar tier PERSONAL (V1.3.0)
5. App nativo iOS + Android com push (V1.4.0)
6. Internacionalização (EN-US live, expandir LATAM)

---

## Metas financeiras detalhadas

### Unit economics target

| Métrica | Meta inicial | Meta 1 ano |
|---------|--------------|------------|
| ARPU (average revenue per user) | R$ 1,50 | R$ 1,90 |
| LTV (lifetime value PRO) | R$ 90 (6m médio) | R$ 180 |
| CAC (custo aquisição) | R$ 18 | R$ 12 |
| LTV/CAC ratio | 5× | 15× |
| Payback period | 4 meses | 1.5 mês |

### Funil esperado (em estado estacionário)

```
100 visitantes → 30 sign-ups (30%)
                  ↓
                 25 ativados (onboarding completo) (83%)
                  ↓
                 20 treinaram ≥1x (80%)
                  ↓
                 14 ativos em 7d (70%)
                  ↓
                 9 ativos em 30d (45%)
                  ↓
                 1.5 convertem PRO no 1º mês (5%)
                  ↓
                 1 retém após 6 meses (66%)
```

---

## Riscos e mitigações

| Risco | Probabilidade | Impacto | Mitigação |
|-------|---------------|---------|-----------|
| Bug grave em produção | Média | Alto | QA estendido + monitoring Sentry |
| Stripe sem aprovação BR | Baixa | Alto | Conta pessoa jurídica pronta |
| App Store reject (iOS) | Média | Médio | Seguir guidelines + ter PWA como backup |
| Churn alto (> 15%) | Média | Alto | Notificações + onboarding repeat |
| Concorrência (MyFitnessPal lança similar) | Baixa | Médio | Foco em personal trainer + comunidade BR |
| CAC alto (> R$ 30) | Média | Médio | Programa afiliados + orgânico |

---

## Marcos & timeline (otimista)

```
Mês 1 (jun/26):  Beta fechado · 30 usuários
Mês 2 (jul/26):  Soft launch · 200 usuários · MRR R$ 300
Mês 3 (ago/26):  Lançamento público · 500 · MRR R$ 750
Mês 4 (set/26):  1.000 usuários · MRR R$ 1.500 · break-even ops
Mês 6 (nov/26):  2.500 usuários · MRR R$ 4.500
Mês 9 (fev/27):  5.000 usuários · MRR R$ 9.000
Mês 12 (mai/27): 10.000 usuários · MRR R$ 18.000 · ARR R$ 216k
Mês 18 (nov/27): 25.000 usuários · MRR R$ 48.000 · ARR R$ 576k
Mês 24 (mai/28): 50.000 usuários · MRR R$ 95.000 · ARR R$ 1.140k
```

---

## Equipe necessária por fase

| Fase | Pessoas | Função |
|------|---------|--------|
| Beta | 1 (founder) | Tudo |
| Soft launch | 1 founder + 1 part-time | Suporte/customer success |
| Público mês 3 | 1 founder + 1 dev junior + 1 marketing freelance | - |
| 5.000 usuários | 3 full-time | Founder + dev sênior + growth |
| 10.000+ | 5 full-time | + designer + suporte |

---

**Versão:** 1.0 — junho/2026 · revisar mensalmente
