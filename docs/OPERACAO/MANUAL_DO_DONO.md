# FORJA — Manual do dono do projeto

> Versão de trabalho: **FORJA - LANÇAMENTO 2027**, baseada na RC2.14. Em 27/12/2026, a correção de onboarding `cdb45e0` foi conferida no site `https://fitforja.netlify.app`; o novo nome e a organização ainda dependem de deploy.
> Pendências antes de ampliar a disponibilidade: validar o painel com sessão admin autenticada, checkout/webhook em modo de teste, entrega do email após configuração do domínio/DNS/Resend e QA em dispositivos reais. Consulte `COMECE_AQUI.md`.

---

## 1. Sua função como dono

Seu trabalho não é fazer tudo. Seu trabalho é manter **clareza, prioridade, qualidade e ritmo**.

- O que entra na sprint
- O que fica fora
- Qual métrica deve subir nesta semana
- Qual bug ou gargalo está bloqueando crescimento

---

## 2. Base entregue na V1.2.0 (resumo executivo)

### Correções de bugs reportados
- **Bug 01 (medidas corporais):** atualiza instantaneamente, sem trocar de aba.
- **Bug 02 (% treino):** agora calcula por série logada vs planejada (granularidade real).

### Mobile-first premium
- **Topbar limpa** no mobile: sem logo/plano/sair fixos.
- **Pull-to-refresh:** arraste pra baixo no topo, a logo FORJA aparece (estilo iOS/Android nativo).
- **Bottom nav refinada:** 5 itens com áreas clicáveis ≥ 44px, safe-area iOS respeitada.

### Telas redesenhadas
- **Dashboard V2:** próximo treino virou protagonista; heatmap GitHub-style de 8 semanas; plano em acordeão.
- **Biblioteca V2:** filtros múltiplos (grupos + experiência); estrutura muscular detalhada.
- **Onboarding V2:** 8 etapas com percepção clara de "estou sendo estudado pela IA".
- **Conta V2:** foto de perfil, edição inline de objetivos, plano embedded.
- **Planos:** apresentação premium mobile, FAQ embedded.

### Novas funcionalidades
- **Cooldown de treino:** se < 12h do último treino, avisa + zera XP/streak.
- **Auto-pause de treino esquecido:** após 3h sem finalizar.
- **Indicador de confiança do 1RM:** "poucos dados" / "média" / "alta".
- **Admin expandido:** Funil de aquisição, Carteira financeira, Live View.

### Documentação completa (novidade)
- `docs/TECNICO/AI_ARCHITECTURE.md` — onde a IA atua e o que custa.
- `docs/TECNICO/NOTIFICATIONS.md` — roadmap completo de notificações.
- `docs/TECNICO/PERSONAL_TRAINER_ARCHITECTURE.md` — recomendação arquitetural.
- `docs/CRESCIMENTO/LAUNCH_PLAN.md` — plano de lançamento.
- `docs/OPERACAO/QA_CHECKLIST.md` — checklist operacional atual.

---

## 3. Sua mão humana — o que tocar agora (1-2h)

### 3.1 Rodar QA completo (`docs/OPERACAO/QA_CHECKLIST.md`)

Abra esse arquivo. Ele tem **8 seções**:
- Smoke test (5 min)
- Bugs corrigidos (10 min)
- Mobile-first (10 min)
- Dashboard V2 (10 min)
- Workout / Calendário / Biblioteca (15 min)
- Onboarding / Conta / Planos (15 min)
- Progresso / Admin / i18n / Auth / Edge cases (10 min)
- Release checklist (5 min)

Tempo total: ~1h20.

### 3.2 Configurar produção

1. **Supabase** — confirmar o projeto de staging/produção (separado do dev):
   - Conferir o histórico e o schema antes de aplicar qualquer migration; a 012 foi executada manualmente e ainda não consta no histórico remoto.
   - Preservar RLS e consultar o guia de deploy antes de mudanças no banco.
   - Usar somente a chave pública do projeto em `config/app-config.js`; segredos ficam no Supabase.

2. **Stripe** — confirmar o modo de teste antes de qualquer compra:
   - Criar produtos para PRO Mensal, PRO Anual, PRO+ Mensal, PRO+ Anual.
   - Atualizar `priceId` em `config/app-config.js`.
   - Configurar webhook endpoint para `/functions/v1/stripe-webhook`.

3. **Resend** (V1.3.0) — opcional, para emails.

4. **PostHog** (analytics) — colar token em `config/app-config.js`.

### 3.3 Recrutar beta (30 testers)

Use o template `docs/CRESCIMENTO/BETA_RELEASE_TEMPLATE.md` para enviar via WhatsApp/Telegram.

### 3.4 Publicar PWA

- Gerar pacote e publicar no projeto Netlify existente; veja `DEPLOY_E_PUBLICACAO.md`.
- URL atual: `https://fitforja.netlify.app`
- Lighthouse: rodar e validar todas as métricas > 85.

### 3.5 Próximos 90 dias (consultar `docs/CRESCIMENTO/LAUNCH_PLAN.md`)

- Mês 1: Beta + ajustes
- Mês 2: Soft launch público
- Mês 3: Crescimento orgânico + afiliados

---

## 4. O que NÃO mexer

| Sistema | Status |
|---------|--------|
| Schema Supabase + RLS | ❌ Não mexer |
| Edge Functions | ❌ Não mexer |
| Stripe webhook handler | ❌ Não mexer |
| `service-worker.js` | ❌ Só mexer se trocar versionamento |
| `wger-catalog.js` | ⚠️ Mexer só para adicionar exercícios (não remover) |
| `gamification.js` | ⚠️ Mexer só com testes |
| `progress-engine.js` (formulas 1RM) | ⚠️ Mexer só com testes |
| `workout-engine.generatePlan` | ⚠️ Mexer só para tweaks finos |

---

## 5. Métricas para acompanhar semanalmente

Acesse via `#/admin` ou PostHog:

| Métrica | Meta semanal |
|---------|--------------|
| Novos sign-ups | +20% WoW |
| Ativação (onboarding completo) | > 80% |
| Treinos finalizados | +15% WoW |
| Conversão PRO | > 5% acumulado |
| Churn mensal | < 8% |
| NPS | > 30 |
| Bugs P0 abertos | 0 |
| Bugs P1 abertos | < 3 |

---

## 6. Comunicação com usuários

### Canais
- Email transacional: Resend (V1.3.0)
- Suporte: suporte@forja.app
- Beta group: WhatsApp privado
- Público: Instagram + LinkedIn pessoal

### Estilo
- Direto
- Sem promessa exagerada
- Foco em evolução real do usuário
- Honesto sobre roadmap

---

## 7. Quando me chamar

**Sempre que:**
- Bug P0 em produção
- Decisão arquitetural (mexer em schema, mudar provedor de IA)
- Pivot de produto
- Negociar parceria estratégica

**Decisão sua:**
- Pricing
- Roadmap de features
- Quem entra no beta
- Marketing copy

---

**Última atualização:** 27/12/2026. Os resumos da V1.2.0 acima são históricos; use o checklist operacional para a situação atual.
