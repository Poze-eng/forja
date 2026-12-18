# FORJA v1.2.1-beta.1 — Release Notes

> **Tipo:** Patch controlado sobre v1.2.0-launch-ready.
> **Data:** 2026-06-09
> **Build:** `1.2.1-beta.1`
> **Service worker:** `forja-v1.2.1-beta1`
> **Compatibilidade:** 100% — sem migração de dados, sem schema novo.

---

## 🎯 Resumo

Patch cirúrgico que corrige todos os bugs P0/P1 reportados e aplica as
melhorias de UX solicitadas, **sem refatoração, sem nova arquitetura e
sem alteração do domínio de treino/cooldown/XP/gamificação/billing**.

- 56 testes automatizados executados (smoke + render + regressão) — **100% passando**.
- 0 erros críticos no console.
- Regressão zero confirmada nos domínios sensíveis.

---

## 🐛 Bugs corrigidos

### P0 (críticos)

| # | Bug | Status |
|---|---|---|
| P0-1 | `Forja.ui.refreshCurrentRoute is not a function` | ✅ Corrigido |
| P0-2 | `Forja.progressEngine.best1RMByExercise is not a function` | ✅ Corrigido |
| P0-3 | Tela de progresso quebrada | ✅ Corrigido |
| P0-4 | Calendário renderizando `Q3Q4S5S6D7S8T9` | ✅ Corrigido |
| P0-5 | Planos PRO mensal/anual sem isolamento | ✅ Corrigido |

**P0-1 — `Forja.ui.refreshCurrentRoute`:**
Adicionado **stub idempotente** de `Forja.ui` em `src/core/utils.js`
(carregado antes de qualquer screen). O `render.js` continua sobrescrevendo
com as implementações reais. Todos os call-sites foram blindados com
optional chaining (`Forja.ui?.refreshCurrentRoute?.()`). Service worker
recebeu bump de versão (`forja-v1.2.1-beta1`) que força refresh do bundle
em PWA com cache antigo.

**P0-2 — `progressEngine.best1RMByExercise`:**
A função já existia no `progress-engine.js` da v1.2.0. O sintoma era
causado por SW stale + ausência de blindagem na `progress.js`. Aplicada
blindagem (try/catch + fallback `[]`) sem alterar cálculos.

**P0-3 — Tela de progresso quebrada:**
Consequência do P0-2. Adicionados `try/catch` por bloco crítico
(`weeklyVolumeSeries`, `monthlyVolumeSeries`, `yearlyVolumeSeries`,
`exercise1RMSeries`) para que falhas isoladas nunca derrubem a página
inteira. Cálculos do progress-engine **intocados**.

**P0-4 — Calendário "Q3Q4S5S6D7S8T9":**
Causa raiz: o card "Últimos 7 dias" do Dashboard usava `<span>` aninhados
que viravam texto corrido quando o CSS não chegava (cache SW stale).
Solução: trocar para `<div>` com `display:block` inline + grid inline
na `.mini-week`. Agora a UI renderiza corretamente mesmo se o CSS falhar.
Mesma defesa aplicada ao cabeçalho do Calendário cheio.

**P0-5 — Isolamento PRO mensal/anual:**
Novo campo aditivo `user.activePlanKey` persiste a **variante** ativa.
Em billing.js:
- Mesma chave → "Plano atual ✓"
- Mesma família (`tier="pro"`), variante diferente → "Já incluído no seu plano" (desabilitado)
- Outras famílias → "Assinar" (habilitado)

Lógica Stripe real (Supabase / webhook) **não foi alterada** — apenas o
simulador local foi enriquecido com `activePlanKey`. Compatível com
contas v1.2.0 já existentes (fallback por `tier`).

### P1 (importantes)

| # | Bug | Status |
|---|---|---|
| P1-1 | Idiomas PT/EN/ES não aplicam | ✅ Corrigido (nav + workout) |
| P1-2 | Cards exigindo refresh manual | ✅ Corrigido |

**P1-1 — Idiomas:**
Os dicionários já existiam mas as screens usavam strings hardcoded.
Fix mínimo (sem refatorar todas as telas):
- **Nav inferior/lateral** agora usa `Forja.t("nav.*")`.
- **Botões "Iniciar/Finalizar treino"** agora usam `Forja.t("workout.*")`.
- Dicionários PT/EN/ES expandidos com `workout.*`, `dashboard.*`, `nav.*`.
- Demais strings continuam em PT-BR via fallback automático.

**P1-2 — Refresh manual:**
- `billing.js` agora chama `refreshCurrentRoute()` após `createCheckoutSession`.
- `settings.js` (troca de papel, salvar perfil, salvar foto, salvar
  reposicionamento) chama refresh em todos os pontos.
- `admin.js` blindado com optional chaining.

---

## ✨ Melhorias de UX

### Dashboard
- **Frase motivacional aleatória** abaixo da saudação (PT/EN/ES, 33 frases por idioma).
- **"Sua evolução" promovida ao topo** (logo após a saudação).
- **Card "Último treino" compacto** em chips em linha única (volume / séries / XP / "Ver histórico"), economiza espaço vertical sem perder informação.
- **Dias do plano concluídos hoje** marcam visualmente em verde com check ✓.
- **Botão "Iniciar treino" premium** — animação shimmer + glow laranja + sweep (respeita `prefers-reduced-motion`).
- **Lembrete amigável semanal** de medidas corporais (descartável).

### Consistência de cores (Spec V1.2.1)
Helper `Forja.utils.pctClass(pct)` unifica todas as faixas:
- `0–29%` → vermelho
- `30–74%` → laranja
- `75–100%` → verde

Aplicado em: workout-meta, progresso, calendário, mini-week.

### Conquistas
- **Popup de celebração** ao desbloquear nova conquista após finalizar treino (nome, descrição, XP, troféu animado). Fila — mostra uma de cada vez se várias desbloqueiam simultaneamente.
- **Galeria de conquistas** acessível em Conta → "Abrir galeria". Mostra desbloqueadas, bloqueadas e barra de progresso de cada uma (com base no contexto calculado pelo gamification — **sem alterar `gamification.js`**).

### Perfil
- **Reposicionamento manual da foto** (modal com sliders X/Y aplicando `object-position`). Não altera o upload — a foto continua como data URL local em `user.photoUrl`.

### Medidas corporais — Spec semanal
- Regra mudou de **diária** para **semanal** (uma medida por semana ISO).
- Mensagem amigável quando bloqueada.
- Lembrete não-intrusivo no Dashboard quando a semana atual não tem medida.

### Painel Personal — proteção de promoção
- Usuário comum **não** pode mais virar Personal Trainer pelo botão público em Conta. Mensagem explica que requer convite do admin.
- Contas com `role === "personal"` continuam funcionando normalmente.
- ADMIN ganhou nova aba **"Convites"**: gera link exclusivo (`?invite=<code>`) que ao ser acessado pelo destinatário promove a conta a `role="personal"` (consumido no boot via `main.js`).

### Painel Admin
- Nova aba **Convites** para gerar/copiar convites de Personal.
- Refresh de aba blindado com optional chaining.
- Demais funcionalidades **intocadas**.

---

## 🛡️ O que NÃO mudou (proibições da Spec respeitadas)

- ✅ Schema Supabase — **intocado**.
- ✅ Migrations — **intocadas** (`001_initial_schema.sql`, `002_pro_schema.sql`, `003_usage_billing_rpc.sql`).
- ✅ Edge Functions — **intocadas** (`generate-workout`, `progressive-overload`, `weekly-report`, `stripe-webhook`, `delete-account`, `create-checkout-session`, `create-customer-portal`).
- ✅ Capacitor config — **intocado**.
- ✅ `workout-engine.js` — **intocado**.
- ✅ `progress-engine.js` — **intocado** (todos os cálculos preservados; export já existia).
- ✅ `gamification.js` — **intocado** (BADGES, XP, streak idênticos).
- ✅ Cooldown logic — **intocada** (12h, opção B preserva XP/streak).
- ✅ Billing logic real (Stripe / Supabase) — **intocada**. Somente o local-simulator foi enriquecido.
- ✅ Estrutura de armazenamento — **preservada**. `forja_app_state_v4` mantém compatibilidade.
- ✅ Contratos públicos — **preservados**. Todos os métodos do repository mantêm assinatura e retorno.
- ✅ Nenhum arquivo removido. Nenhum módulo renomeado. Nenhum arquivo movido.

---

## 📦 Arquivos modificados

### Editados (modificação cirúrgica)
- `config/app-config.js` — bump de build.
- `index.html` — bump meta + include de styles-v1.2.1.css + 3 scripts novos.
- `service-worker.js` — bump de versão.
- `src/main.js` — captura de `?invite=` + stub seguro de `Forja.ui` redundante.
- `src/core/utils.js` — helpers `pctClass`, `pctColor`, `weekKey` + stub `Forja.ui`.
- `src/i18n/{pt-BR,en-US,es-ES}.js` — chaves expandidas.
- `src/ui/render.js` — nav labels via `Forja.t()`.
- `src/ui/screens/dashboard.js` — várias melhorias UX.
- `src/ui/screens/workout.js` — CTA premium + popup de conquistas no finish + i18n.
- `src/ui/screens/progress.js` — blindagens defensivas.
- `src/ui/screens/calendar.js` — header defensivo + cores via pctClass.
- `src/ui/screens/settings.js` — bloqueio self-promote, galeria, reposicionar foto.
- `src/ui/screens/billing.js` — isolamento mensal/anual via `activePlanKey`.
- `src/ui/screens/admin.js` — aba Convites.
- `src/data/local-repository.js` — `activePlanKey` + regra semanal de medidas.

### Novos
- `src/ui/styles-v1.2.1.css` — estilos aditivos.
- `src/domain/motivational-quotes.js` — 33 frases × 3 idiomas.
- `src/ui/components/achievement-popup.js` — popup de celebração.
- `src/ui/components/achievement-gallery.js` — galeria de conquistas.

### Documentos
- `RELEASE_NOTES_V1.2.1_BETA1.md` (este).
- `PATCH_ANALYSIS.md`.
- `QA_REPORT.md`.
- `CHANGELOG.md`.

---

## 🔁 Rollback

1. Restaurar `index.html` e `service-worker.js` da v1.2.0.
2. Em PWA, ao recarregar, o cache `forja-v1.2.0-mobile-ai-ready` volta a servir (não foi apagado — apenas ficou inativo).
3. Sem migração de dados necessária. Campo `activePlanKey` é ignorado pela v1.2.0.

---

## 🧪 Validação automatizada

Executados em `jsdom` contra a build servida localmente:

```
SMOKE     12/12 ✓
RENDER    15/15 ✓
REGRESSION 29/29 ✓
TOTAL     56/56 ✓     0 erros críticos
```

Detalhes em `QA_REPORT.md`.
