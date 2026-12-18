# FORJA v1.2.0 — Release Notes

**Codename:** Launch Ready
**Tag:** `v1.2.0-launch-ready`
**Data:** junho/2026
**Base anterior validada:** v1.1.1-p3

---

## TL;DR

FORJA v1.2.0 transforma a base v1.1.1-p3 (já validada manualmente) em um **produto mobile-first premium, pronto para beta fechado e publicação nas lojas**. Zero quebras na superfície validada. Dois bugs reportados foram corrigidos. UX foi elevada em **8 telas críticas**. Documentação consolidada em 6 novos arquivos.

---

## Tabela de impacto

| Área | Tipo | Risco |
|------|------|-------|
| Bugs (medidas + percentual) | Correção | Baixo (testado) |
| Topbar mobile | Redesign | Médio (UX nova, todos os flows testados) |
| Bottom nav | Refinamento | Baixo |
| Dashboard | Redesign V2 | Médio (mantém todos os dados/lógica) |
| Workout | Refinamento + cooldown + timeout | Baixo |
| Calendário | Recálculo % + visual | Baixo |
| Biblioteca | Filtros novos + mídia preparada | Médio (filtros são opcionais) |
| Onboarding | 5 → 8 etapas | Baixo (compatível com perfis antigos) |
| Conta | Redesign V2 + foto | Baixo |
| Planos | Redesign mobile | Baixo |
| Progresso | Confiança 1RM + clean | Baixo |
| Admin | Funil + Carteira + Live | Baixo (rota oculta) |

**Risco geral:** **BAIXO/MÉDIO** com forte cobertura no checklist de regressão.

---

## Lista de arquivos alterados

### Modificados
- `src/ui/render.js` (reescrito — shell mobile/desktop separados + PTR)
- `src/ui/screens/dashboard.js` (Dashboard V2)
- `src/ui/screens/workout.js` (Bug 02 + cooldown + timeout)
- `src/ui/screens/calendar.js` (Bug 02 fix)
- `src/ui/screens/library.js` (filtros múltiplos + experiência + estrutura muscular)
- `src/ui/screens/onboarding.js` (V2 — 8 etapas)
- `src/ui/screens/settings.js` (Conta V2 + foto)
- `src/ui/screens/billing.js` (mobile premium)
- `src/ui/screens/progress.js` (confiança 1RM + limpeza)
- `src/ui/screens/admin.js` (funil + carteira + live view)
- `src/data/local-repository.js` (Bug 01 fix + 1 medida/dia)
- `src/core/store.js` (novos campos)
- `config/app-config.js` (build + feature flags V1.2.0)
- `index.html` (CSS V1.2.0 + meta versão)
- `CHANGELOG.md`

### Criados
- `src/ui/styles-v1.2.0.css`
- `docs/AI_ARCHITECTURE.md`
- `docs/NOTIFICATIONS.md`
- `docs/PERSONAL_TRAINER_ARCHITECTURE.md`
- `RELEASE_NOTES_V1.2.0.md` (este)
- `COMPATIBILITY_REPORT_V1.2.0.md`
- `LAUNCH_PLAN.md`
- `QA_CHECKLIST_V1.2.0.md`

### NÃO alterados (preservados)
- `src/data/supabase-repository.js`
- `src/data/wger-catalog.js`
- `src/data/exercise-media-loader.js`
- `src/data/exercise-media-map.json`
- `src/domain/workout-engine.js`
- `src/domain/progress-engine.js`
- `src/domain/gamification.js`
- `src/core/utils.js`
- `src/core/analytics.js`
- `src/i18n/*` (todos)
- `src/ui/components/ui-kit.js`
- `src/ui/router.js`
- `src/ui/screens/auth.js`
- `src/ui/screens/history.js`
- `src/ui/personal/personal.js`
- `supabase/migrations/*.sql` (todas as 3)
- `supabase/functions/*` (todas as 7 edges)
- `capacitor.config.json`
- `service-worker.js`
- `public/manifest.webmanifest`

---

## Como testar a release

1. Servir o app: `npm run serve` ou `python3 -m http.server 8080`.
2. Abrir em iPhone Safari ou Chrome Android (DevTools mode mobile).
3. Rodar o checklist em `QA_CHECKLIST_V1.2.0.md`.
4. Reportar qualquer regressão via Issues.

---

## Riscos conhecidos

| Risco | Probabilidade | Mitigação |
|-------|---------------|-----------|
| PTR conflitar com swipe-to-go-back do iOS Safari | Baixa | Apenas dispara em `scrollY === 0` e direção positiva |
| Bottom nav cobrir conteúdo em telas muito pequenas (< 320px) | Baixa | Padding bottom já calcula safe-area + 96px |
| Acordeão do plano não abrir em iOS antigo (< 14) | Muito baixa | `<details>` é suportado desde iOS 6 |
| Upload de foto > 2MB falhar | Esperado | Toast claro: "Foto muito grande (limite 2MB)" |
| Cooldown chatear power users que treinam 2x/dia | Possível | Não bloqueia; é só aviso. Flag desativável em config |

---

## Próximos passos pós-V1.2.0

Ver `LAUNCH_PLAN.md` para roadmap detalhado.

Sugestões prioritárias:
1. Beta fechado com 30 usuários (2 semanas)
2. Ativar Stripe em produção
3. Configurar PostHog para analytics reais
4. Build Capacitor → TestFlight (iOS) + Play Console Internal (Android)
5. Implementar V1.3.0: Push notifications + Tier Personal

---

**Released by:** FORJA Engineering · junho/2026
