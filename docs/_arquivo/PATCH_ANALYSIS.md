# FORJA v1.2.1-beta.1 — PATCH_ANALYSIS

> **Tipo:** Patch controlado sobre v1.2.0-launch-ready.
> **Escopo:** correção de bugs P0/P1 + melhorias visuais de UX **sem alterar
> domínio de treino, cooldown, XP, conquistas, billing ou schema Supabase**.
> **Estratégia geral:** alterações cirúrgicas, aditivas sempre que possível,
> preservando todos os contratos públicos e o fluxo existente.

---

## 1. Mapeamento do projeto existente

### Camadas
| Camada | Arquivos lidos | Observação |
|---|---|---|
| Core | `main.js`, `core/store.js`, `core/utils.js`, `core/analytics.js` | Store reativo simples com `subscribe`/`set`/`patch`. **Não alterar API.** |
| Config | `config/app-config.js` | Tiers, planos billing, features. **Não alterar shape.** |
| i18n | `i18n/i18n-core.js`, `pt-BR.js`, `en-US.js`, `es-ES.js` | Dicionários prontos, **mas os screens não consomem** → idiomas não aplicam. |
| Domínio | `domain/workout-engine.js`, `domain/progress-engine.js`, `domain/gamification.js` | **NÃO TOCAR cálculos.** `progressEngine.best1RMByExercise` já existe (export ok). |
| Data | `data/local-repository.js`, `data/supabase-repository.js`, catálogo wger | Métodos: `boot`, `signIn`, `signUp`, `signOut`, `saveUser`, `saveSession`, `createCheckoutSession`, etc. |
| UI shell | `ui/render.js`, `ui/router.js`, `ui/components/ui-kit.js` | `Forja.ui = { render, forceFullRender, refreshCurrentRoute }` — função existe. |
| Screens | `screens/{auth,onboarding,dashboard,workout,progress,history,library,billing,settings,calendar,admin}.js` | Cada screen exporta `{ view, bind, cleanup? }`. |
| Personal/Admin | `ui/personal/personal.js`, `screens/admin.js` | Personal acessível via `?app=personal`. Admin via `#/admin`. Settings tem botão livre para virar personal. |

### Fluxos críticos (NÃO ALTERAR)
- **Bootstrap:** `main.js → router.init() → store.subscribe(render) → repository.boot() → forceFullRender()`.
- **Render:** debounce com rAF, shell só refeito quando `user/onboarding/booted/route` mudam.
- **Treino:** `workout.js` `view()` → `bind()` → `registerSet()` → `saveUser/saveSession`. Cooldown calculado em `computeCooldown()` (12h). Cronômetro auto-pausa em 3h.
- **XP/Streak:** `gamification.evaluateBadges()` chamado **só** em `finalizar treino`. `xpForSession` mantida intacta.
- **Billing:** `repository.createCheckoutSession(planKey)` → mocked local (`tier = plan.tier`).
- **Progresso:** `progress.js` chama `weeklyVolumeSeries`, `monthlyVolumeSeries`, `yearlyVolumeSeries`, `exercise1RMSeries`, `best1RMByExercise`.

---

## 2. Bugs P0 — diagnóstico e estratégia

### P0-1 — `Forja.ui.refreshCurrentRoute is not a function`
- **Origem:** `src/ui/render.js` define `Forja.ui = { render, forceFullRender, refreshCurrentRoute }` (linha 345).
- Chamado por: `workout.js`, `progress.js`, `settings.js`, `calendar.js`, `admin.js`, `render.js` (PTR), `i18n-core.js`.
- **Causa real do erro reportado:** ordem de scripts em `index.html` carrega `render.js` **depois** de todos os screens, e também depois de `i18n-core.js`. Existem janelas onde `Forja.ui` ainda não foi atribuído quando algum código tenta acessá-lo (ex.: hot path durante reload com cache parcial / SW stale / chamada precoce por listener de hashchange instalado por `router.init()` **antes** do `render.js` rodar).
- **Estratégia (aditiva, zero risco):** publicar um **stub idempotente** de `Forja.ui` em `main.js`/`utils.js` antes da definição real, com `refreshCurrentRoute` e `forceFullRender` como no-ops seguros até `render.js` sobrescrever. Adicionalmente, blindar **todos** os call-sites com `Forja.ui?.refreshCurrentRoute?.()` (já é o padrão usado por `i18n-core.js`).

### P0-2 — `Forja.progressEngine.best1RMByExercise is not a function`
- **Origem:** `src/domain/progress-engine.js` linha 173 implementa e linha 199 exporta.
- **Causa real:** mesmo problema — em janelas de SW cache obsoleto, ou em `progress.js` se executado antes do load, a referência fica indefinida.
- **Estratégia:** garantir bump de versão no service worker (`forja-v1.2.1-beta1-...`) que invalida o cache antigo. Blindagem em `progress.js`: `Forja.progressEngine?.best1RMByExercise?.(...) || []` evita crash mesmo se o módulo não tiver carregado.

### P0-3 — Tela de progresso quebrada
- **Sintoma:** decorrência de P0-2 (uma única exceção em `view()` zera a tela inteira).
- **Estratégia:** as defesas de P0-2 já restauram a renderização. Adicionar `try/catch` envolvendo cada bloco de carta crítico em `progress.js` para que falhas isoladas não derrubem a página inteira.

### P0-4 — Calendário renderizando `Q3Q4S5S6D7S8T9`
- **Localização:** card "Calendário · Últimos 7 dias" do **Dashboard** (`dashboard.js`, `calendarShortcutCard()`).
- **Causa raiz:** estrutura `<span class="mw-cell"><span class="mw-wd">Q</span><span class="mw-num">3</span></span>`. Quando o CSS `.mw-cell`/`.mw-wd`/`.mw-num` **não** carrega (cache SW antigo, falha de fetch do CSS, ou ordem de specificity), os spans são todos `inline` → "Q3Q4S5S6D7S8T9".
- **Estratégia:**
  1. Substituir os `<span>` internos por `<div>` (block por default) — fallback seguro mesmo sem CSS.
  2. Adicionar estilos inline `style="display:block"` em `mw-wd`/`mw-num` para máxima resiliência.
  3. Bump de versão do SW força refresh do CSS.

### P0-5 — Isolamento de planos PRO mensal/anual
- **Causa raiz:** `local-repository.createCheckoutSession()` só guarda `user.tier = plan.tier` (`"pro"`). A **variante** (mensal/anual) é perdida. A tela `billing.js` decide `isCurrent` por `currentTier === plan.tier` → ambos PRO viram "Plano atual" simultaneamente, sem isolamento real.
- **Estratégia (aditiva, não muda contrato):**
  1. Persistir adicionalmente `user.activePlanKey` (campo novo, opcional, default `null`).
  2. Em `billing.js`, `isCurrent` passa a olhar `activePlanKey === key` quando houver `activePlanKey`; fallback para a regra antiga de tier. Para planos da mesma família (mesmo `tier`), o **outro** plano fica como "Já incluído" (desabilitado).
  3. Lógica de billing real **não muda** (apenas o local-simulator). Stripe Webhook permanece intacto.

---

## 3. Bugs P1 — diagnóstico e estratégia

### P1-1 — Idiomas não aplicam mudança
- **Causa raiz:** dicionários `pt-BR`/`en-US`/`es-ES` existem; `setLocale` força `forceFullRender`. Mas screens usam strings **hardcoded** em PT-BR (não chamam `Forja.t(...)`).
- **Estratégia mínima (sem refatorar tudo):**
  - Traduzir os **labels da nav** (mais visíveis): `render.js` passa a usar `Forja.t("nav.home")` etc.
  - Traduzir o **botão de iniciar/finalizar treino** (mais conspícuo da tela de treino).
  - Traduzir os títulos da tela de auth, principalmente.
  - Dashboard, Settings ganham títulos i18n.
  - Strings residuais permanecem em PT-BR via fallback (já implementado em `Forja.t`).

### P1-2 — Cards exigem refresh manual
- **Causa raiz:** alguns binds disparam `Forja.repository.save*()` mas não chamam `refreshCurrentRoute()` depois (settings: troca de papel — chama; medida corporal — chama). Onde falha:
  - **Photo upload:** chama `refreshCurrentRoute` ✓
  - **Save profile:** chama ✓
  - **Save metric:** chama ✓
  - Faltam: rota Conta pós-`createCheckoutSession` (Settings → Planos retorna mas tier não rebobinou); admin tabs; alguns side effects.
- **Estratégia:** padronizar — sempre que `repository.save*` for chamado em screen, garantir `refreshCurrentRoute()` no `finally`. Onde só houver mutação de `store.state`, garantir `store.patch()` ou `refreshCurrentRoute()`.

---

## 4. Melhorias de UX — estratégia

| Melhoria | Arquivo | Estratégia |
|---|---|---|
| Frase motivacional aleatória (mín. 30) | `dashboard.js` | Array de 30+ frases, exibida abaixo de "Boa tarde, Nome". Trocada a cada `view()`. |
| Cores 0–29 vermelho / 30–74 laranja / 75–100 verde | `dashboard.js`, `calendar.js`, `workout.js`, helper utilitário | Função `pctClass(pct)` adicionada em `utils.js` e usada nos pontos visíveis. **Não altera valores numéricos.** |
| Mover "Sua evolução" para topo | `dashboard.js` | Mover `progressionCard` para logo após o hero (preservando funcionalidades). |
| Card "Último treino" compacto | `dashboard.js` | Substituir grid 3 colunas por linha única com chips. |
| Dias de treino concluídos em verde | `dashboard.js` `calendarShortcutCard` | Já existe `is-green` quando há sessão. Reforçar com tooltip e ajustar para também ficar verde no painel "plano ativo". |
| Botão "Iniciar treino" destaque premium | `workout.js`, `dashboard.js` (cta) | Adicionar classe `btn-start-premium` + estilos em `styles-v1.2.1.css` (novo arquivo) com glow/pulse — sem mexer no JS. |
| Popup de conquista | Novo helper em `gamification` ou `utils` | Toast estilizado/modal leve ao detectar nova conquista após finalizar treino. |
| Galeria de conquistas | `screens/settings.js` (link) + `screens/dashboard.js` | Modal/route lateral mostrando desbloqueadas + bloqueadas + progresso. Adicionar como **modal** dentro de Settings (sem nova rota — preserva router). |
| Reposicionar foto de perfil | `settings.js` | Slider X/Y para `object-position`. Sem alterar upload (data URL local mantido). |

### Medidas corporais — semanal
- Hoje: bloqueia 1/dia.
- Spec: tratar como **semanal**. Estratégia: bloquear se já existe medida na mesma semana ISO; lembrete amigável após 7 dias. **Não muda contrato `addBodyMetric`**, só a regra de bloqueio.

### Treino — apenas ajustes visuais
- `cooldown-notice` mantém lógica, apenas tipografia/espaçamentos.
- Cores do progresso usam helper `pctClass` (consistência).
- **Lógica intocada.**

### Painel Personal
- Usuário comum **NÃO** pode virar personal pelo botão "Personal Trainer" em Settings — remover (ocultar) o caminho público; manter painel acessível só para `role === "personal"` já existente (mantém compatibilidade com contas já-personal).
- Personal só se torna personal via `?invite=<code>` (link gerado por ADMIN).
- Em Settings, exibir mensagem "Personal Trainer requer convite do administrador".
- **ADMIN gain ability:** seção "Convites de Personal" — gera token local (mock para v1.2.1; em produção, edge function), copia URL com `?invite=<code>`.
- Fluxo: ADMIN → gera convite → usuário clica no link → vira personal (via processamento em `main.js` de `?invite=` antes do boot normal).
- **Sem quebrar:** contas já com `role="personal"` continuam funcionando.

### Painel ADMIN
- Já existe e funciona. Apenas: garantir `refreshCurrentRoute` nos botões de aba (já existe). Adicionar nova aba "Convites" para gerar convites de personal.

---

## 5. Arquivos afetados — lista completa

### Modificações (cirúrgicas)
| Arquivo | Motivo | Impacto | Risco |
|---|---|---|---|
| `index.html` | Bump version meta; incluir novo CSS aditivo `styles-v1.2.1.css`. | Visual + cache busting. | Baixo |
| `service-worker.js` | Bump version cache para forçar refresh de assets. | Cache busting. | Baixo |
| `config/app-config.js` | Bump `build` para `"1.2.1-beta.1"`. | Identificação versão. | Nenhum |
| `src/core/utils.js` | Adicionar helpers: `pctClass`, `pctColor`, `weekKey`, `motivationalQuote`. Stub seguro `Forja.ui` (no-op até render.js sobrescrever). | Aditivo. | Baixo |
| `src/ui/render.js` | Nav labels passam por `Forja.t()`. PTR robustez. | Idioma aplica em nav. | Baixo |
| `src/ui/screens/dashboard.js` | Frase motivacional, reordenar "Sua evolução" para topo, compactar "Último treino", mini-week com `<div>` resiliente, cores pctClass, CTA premium do "Iniciar treino". | Layout dashboard. | Médio (testar grids) |
| `src/ui/screens/workout.js` | Apenas: CTA premium do "Iniciar treino", cores via pctClass. **Sem mexer em lógica.** | Visual. | Baixo |
| `src/ui/screens/progress.js` | Guards de segurança para evitar tela quebrada. Tabs traduzidas. | Resiliência. | Baixo |
| `src/ui/screens/calendar.js` | Cores via pctClass uniforme. Defensivo no header dos dias. | Visual. | Baixo |
| `src/ui/screens/settings.js` | Bloquear self-promote para personal; adicionar reposicionamento foto; abrir galeria de conquistas; mostrar "Aceitando convite" caso `?invite`. | UX + permissão. | Médio |
| `src/ui/screens/billing.js` | Usar `activePlanKey` para isolamento mensal/anual. | Lógica billing local. | Médio |
| `src/ui/screens/admin.js` | Nova aba "Convites" para gerar convite de personal. | Aditivo. | Baixo |
| `src/data/local-repository.js` | Persistir `activePlanKey` em `createCheckoutSession`. `addBodyMetric` passa a checar **semana** em vez de dia. Manter mensagem amigável. | Lógica local. | Médio |
| `src/i18n/pt-BR.js`, `en-US.js`, `es-ES.js` | Adicionar chaves: `nav.*`, `workout.start`, `workout.finish`, `dashboard.welcome`. Já existe a maioria — completar. | Aditivo. | Nenhum |
| `src/main.js` | Tratar `?invite=<code>` antes do boot. Stub de `Forja.ui` pré-boot. | Aditivo. | Baixo |

### Novos arquivos
| Arquivo | Motivo |
|---|---|
| `src/ui/styles-v1.2.1.css` | Estilos da v1.2.1: CTA premium pulse, mini-week defensivo, popup de conquista, galeria, mover plano. **Aditivo** — não sobrescreve regras existentes a menos que necessário. |
| `src/domain/motivational-quotes.js` | Lista de 30+ frases motivacionais em PT/EN/ES. |
| `src/ui/components/achievement-popup.js` | Componente de popup de celebração de conquista. |
| `src/ui/components/achievement-gallery.js` | Modal de galeria de conquistas (desbloqueadas/bloqueadas/progresso). |
| `RELEASE_NOTES_V1.2.1_BETA1.md` | Release notes. |
| `QA_REPORT.md` | Checklist QA executada. |
| `CHANGELOG.md` | Atualização do changelog com a v1.2.1-beta.1. |
| `PATCH_ANALYSIS.md` | Este documento. |

### Arquivos **NÃO TOCADOS** (proibidos por regra)
- `supabase/migrations/*.sql` — schema intocado.
- `supabase/functions/*.ts` — edge functions intocadas.
- `capacitor.config.json` — intocado.
- `src/data/wger-catalog.js`, `wger-media-map.json`, `exercise-media-loader.js` — intocado.
- `src/domain/workout-engine.js` — intocado.
- `src/domain/gamification.js` — intocado (regras de XP/streak/badges preservadas).
- `src/domain/progress-engine.js` — intocado (cálculos preservados; export já existe).
- `src/data/supabase-repository.js` — intocado (modo Supabase preservado).
- `src/core/store.js`, `src/core/analytics.js` — intocados.

---

## 6. Estratégia de rollback

1. **Versionamento isolado:** distribuir a v1.2.1-beta.1 em ZIP separado. Não sobrescrever o ZIP v1.2.0.
2. **Service worker:** novo cache `forja-v1.2.1-beta1-…` mantém os caches v1.2.0 anteriores até `activate`. Se necessário reverter, basta restaurar `index.html` e SW da v1.2.0 — os caches v1.2.0 voltam a servir.
3. **localStorage:** todas as chaves preservadas (`forja_app_state_v4`, `forja:locale`, `forja:dayComments:*`). Campo novo `activePlanKey` é opcional/aditivo — apps em v1.2.0 ignoram.
4. **Sem migração de dados** necessária.
5. **Sem alteração em endpoints Stripe/Supabase** — o fluxo real (não-local) permanece byte-idêntico.

---

## 7. Confirmação dos princípios

- [x] Schema Supabase intocado.
- [x] Migrations intocadas.
- [x] Edge functions intocadas.
- [x] Service worker apenas com bump de versão (mesma estrutura).
- [x] Capacitor config intocado.
- [x] Domínio de treino intocado.
- [x] Domínio de progressão intocado.
- [x] Domínio de gamificação intocado.
- [x] Cooldown logic intocado.
- [x] Billing logic real intocada (somente o simulador local foi enriquecido com `activePlanKey`).
- [x] Estrutura de armazenamento preservada.
- [x] Contratos públicos preservados.
- [x] Nada removido.
- [x] Nenhuma arquitetura nova.
- [x] Nenhum módulo renomeado.
- [x] Nenhum arquivo movido.
- [x] Sem refatoração.
- [x] Sem reescrita.

---

**Aprovado para implementação.**
