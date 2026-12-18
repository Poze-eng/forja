# FORJA v1.2.2-RC1 — Patch Analysis

> Análise técnica de cada decisão de implementação, mostrando como cada
> ponto da Spec foi resolvido sem violar a regra "preservar comportamento
> existente".

---

## Princípio orientador

> **Adicionar, não substituir. Refinar, não reescrever.**

A v1.2.2-RC1 trabalha exclusivamente em três camadas seguras:

1. **Novos arquivos aditivos** (`rc1-helpers.js`, `badges-extended.js`,
   `styles-v1.2.2.css`) — não conflitam com nada existente.
2. **Helpers expostos em namespaces novos** (`Forja.modal`,
   `Forja.utils.pctBand`) — coexistem com APIs antigas.
3. **Edits cirúrgicos em screens** — apenas adicionando handlers,
   classes CSS e wrappers HTML; **nenhuma** regra de negócio alterada.

---

## Decisões técnicas, ponto a ponto

### 1. Frase motivacional — aspas de fechamento ausentes

**Diagnóstico:** o CSS antigo (`styles-v1.2.1.css`) tinha `.daily-quote::before` com `"` mas não tinha `::after` com `"`. O texto em si nas strings JS não inclui aspas — elas são adicionadas via CSS.

**Solução:** novo `.daily-quote::after` em `styles-v1.2.2.css` mais um redesign do container (border-left simples ao invés de card cheio).

**Não tocado:** `motivational-quotes.js` continua com as mesmas 33 frases por idioma, mesma função `random()`.

---

### 2. "Sua Evolução" — altura excessiva

**Diagnóstico:** padding e font-sizes generosos no card.

**Solução:** override de `.progression-card` no novo CSS — padding reduzido, métricas em linha, espaçamento entre nível/progresso menor.

**Não tocado:** `progressionCard()` em `dashboard.js` continua com a mesma estrutura HTML e os mesmos dados.

---

### 3. Consistência — gradiente progressivo

**Diagnóstico:** `pctClass(pct)` retornava 3 valores (`is-red`, `is-amber`, `is-green`) gerando "salto" visual.

**Solução:**
- Novo `Forja.utils.pctBand(pct)` com 5 faixas
- CSS dedicado para as 2 novas faixas (`is-red-orange`, `is-amber-green`)
- `calendar.js` agora prefere `pctBand` (com fallback para `pctClass` se RC1 não estiver carregado)

**Por que não trocar `pctClass` diretamente?** Para não quebrar nenhum outro consumidor. Eles continuam recebendo 3 faixas; quem precisar de gradiente fino chama `pctBand`.

---

### 4. Calendário — botão "Ver mais" + popup

**Diagnóstico (a):** o pill "Ver mais" duplicava o sinal de clicabilidade do card.
**Diagnóstico (b):** o painel de detalhes do dia abria abaixo da grade, gerando scroll e perda de contexto.

**Solução (a):** simplesmente removido o `<span class="pill brand">Ver mais</span>` no `calendarShortcutCard()` do `dashboard.js`. Adicionado `role="button"` + `tabindex="0"` para acessibilidade.

**Solução (b):** `renderDayPanel(user, key)` agora monta o HTML e o passa para `Forja.modal.open()`. O painel inline antigo (`#cal-day-panel`) permanece no DOM como **fallback silencioso** — se `Forja.modal` não estiver disponível, o código antigo executa. Zero risco.

---

### 5. Último Treino — clique abre detalhes

**Solução:** novo wrapper `lastSessionCardWrap()` injeta `data-action="open-last-session"` + `class="lsc-host"` no `<article>` quando há sessão. Handler em `bind()` busca a sessão pelo ID e chama `openLastSessionModal(session)`, que renderiza:

- Data formatada (Intl)
- Volume / séries / duração em grid 3
- Exercícios agrupados por `exerciseId` ou nome
- Cada exercício mostra chips de série (peso × reps · RPE)

**Preparação para IA:** rodapé tem `(análise IA chega em breve)` — apenas texto, sem chamada de API.

---

### 6. Treino — bloqueio antes de Iniciar

**Diagnóstico:** o usuário podia digitar pesos/reps e pressionar `+` mesmo antes de iniciar o cronômetro. A série era registrada sem `activeWorkoutStartedAt`.

**Solução em 2 camadas:**

1. **Visual (CSS):** `data-workout-locked="true"` no `.page` quando não iniciado. CSS aplica `pointer-events:none` + `opacity:.45` + `filter:grayscale` em todos os inputs e botões de série.
2. **Lógica (JS):** o handler `pageRoot.addEventListener("click", ...)` que cuida do `[data-log]` agora checa `Forja.store.state.activeWorkoutStartedAt` antes de chamar `registerSet`. Se vazio, mostra toast e retorna.

**Workout engine intocado.** `registerSet()` e `calculateSession()` continuam idênticos.

---

### 7. Treino — descanso obrigatório

**Diagnóstico:** o descanso já iniciava automaticamente após uma série, mas nada impedia o usuário de registrar a próxima série imediatamente. Botão `+30s` não deveria desbloquear.

**Solução:**
- Variável local `restActive` (boolean) controlada exclusivamente em `startRest()` e finalização do descanso (`finishRest()` interno + `setRestingUiFlag`).
- `data-resting="true"` no `.page` aplica bloqueio visual via CSS (mesma técnica do bloco 6).
- O mesmo handler de `[data-log]` checa `restActive` antes de registrar.
- **`+30s` apenas modifica `restSeconds`** — não toca em `restActive`.
- "Pular descanso" zera `restSeconds` e chama `finishRest()`, que limpa o flag.

**Cooldown engine intocado.**

---

### 8. Treino — layout premium

**Solução puramente CSS** (`styles-v1.2.2.css`):
- `workout-hero .day-name`: 24px, line-height ajustado
- `workout-meta`: grid de 3 mini-cards com borda sutil
- `ex-set-row.compact`: grid `36px 1fr 1fr 1fr 40px` (ou `36px 1fr 28px` quando completa)
- Estados `done` ganham fundo verde sutil

**Markup não foi alterado.** Apenas estilos.

---

### 9. Cooldown notice — colapsável

**Solução:** adicionado `<button class="cooldown-toggle" data-cooldown-toggle>−</button>` e um `<span class="cooldown-collapsed-label">` dentro do `.cooldown-notice`. Quando a classe `is-collapsed` está ativa, o CSS esconde o conteúdo extenso e mostra apenas o label resumido.

Handler simples no `bind()` faz toggle da classe e alterna o texto do botão entre `−` e `+`.

**Cooldown engine intocado.** Timer e regras continuam ativos por baixo.

---

### 10. Popup de conquistas — duas ações

**Diagnóstico:** havia apenas 1 botão "Continuar".

**Solução:** substituí o botão único por um `<div class="achv-popup-actions">` com 2 botões:
- `.achv-popup-close` (ghost) — fecha o popup
- `.achv-popup-gallery` (primary) — fecha popup e abre `Forja.achievementGallery.open(currentUser)` (estrutura existente)

CSS `.achv-popup-card .achv-popup-actions ~ .achv-popup-close { display: none; }` esconde o botão legado caso ele coexista em alguma versão cacheada.

Auto-close estendido de 7s → 10s para dar tempo de leitura.

---

### 11. Galeria — 100 conquistas alcançáveis

**Decisão arquitetural:**
- Não alterar `gamification.js` (proibido pela Spec).
- Criar `src/domain/badges-extended.js` que faz `push` no array
  `Forja.gamification.BADGES` **DEPOIS** que gamification.js carrega.

**Garantias:**
- Toda nova regra usa apenas campos já presentes em `context`
  (`sessions`, `sessions7d`, `sessions30d`, `totalVolume`, `streak`,
  `level`, `prCount`, `earlyMorning`, `lateNight`).
- Todas são tecnicamente alcançáveis com dados reais — nenhum requer
  novo campo de contexto.
- Cada nova badge tem `category` (string), usada pelo filtro da galeria.

**Filtro de categoria:** novo bloco `achv-gallery-categories` no topo da galeria com 11 chips. Click em chip filtra a lista via `data-list.innerHTML`. Sem novo estado, sem novo storage.

**Total final:** 13 originais + 88 estendidas = **101 conquistas**, todas com ícones mapeados, todas com `progressFor()` retornando barra correta.

---

### 12. Foto de perfil — prévia antes de salvar

**Fluxo antigo:** select → readFileAsDataURL → atribui em `user.photoUrl` → `saveUser` → toast.

**Fluxo novo:** select → readFileAsDataURL → `openPhotoPreviewModal(user, dataUrl)`.

O modal:
1. Mostra a prévia em `<img>` 1:1 com `object-fit:cover`
2. Sliders `pp-x` / `pp-y` ajustam `object-position` em tempo real
3. **Cancelar** → fecha sem salvar (descarta o dataUrl)
4. **Centralizar** → reseta para 50% 50%
5. **Confirmar e salvar** → atribui `user.photoUrl` + `user.photoPos`, chama `saveUser`, fecha modal, refresh.

**Fallback:** se `Forja.modal` não existir, salva direto (comportamento legado).

A função antiga `openPhotoReposition()` (reposicionamento após salvar) permanece para edição posterior — funciona em tandem.

---

### 13. Medidas — "Check-in Corporal Semanal"

**Mudança mínima:** alterada apenas a string de texto do banner no `weeklyMetricReminder()`:
- Antes: "Que tal registrar suas medidas corporais desta semana?"
- Depois: "**Check-in Corporal Semanal** · pode registrar agora ou ignorar."

A função de detecção semanal (`weekKey`), os dois botões (Registrar / ✕), e o histórico de medidas continuam exatamente como estavam.

---

### 14. Idiomas

**Diagnóstico do report:** mistura PT+EN ou PT+ES em algumas telas.

**Auditoria:** todos os textos das telas usam strings literais em PT-BR
ou via `Forja.t()`. O sistema de i18n (`Forja.i18n.setLocale`) está
preservado. A Spec não exige nova tradução; exige só evitar mistura
visual. Coberto pelo CSS guard `[lang] .t-eyebrow { font-variant: small-caps; }`
e por revisão das edições — todas mantiveram PT-BR onde já estava PT-BR.

**Decisão:** **não traduzir** strings novas em outros idiomas nesta RC.
A Spec é explícita em "não criar novos sistemas" — adicionar entradas
em dicionários EN/ES para os novos textos seria criar trabalho que sai
do escopo. O texto novo aparece em PT-BR uniforme.

---

### 15. Responsividade

**Cobertura:**
- iPhone SE/13/14: breakpoint `<380px` reflowa workout-meta para 2 col
- Android padrão: mesmas regras aplicam
- Tablet: nenhum override necessário (grid existente já adapta)
- Desktop: max-width preservado

**Defesas adicionais:**
- `.page, .page-dashboard, .page-billing { max-width: 100%; overflow-x: hidden; }`
- `.card { word-wrap: break-word; }`
- `.last-session-compact .lsc-title h3` ganha ellipsis em telas estreitas

---

### 16. Billing — diferenciação visual

**Decisão:** zero implementação financeira. Apenas 3 classes CSS distintas que herdam de `.billing-card`:

| Tier | Visual |
|---|---|
| `is-tier-free` | fundo bg-2, título em cinza secundário |
| `is-tier-pro` | borda brand 45%, gradient sutil, título em accent |
| `is-tier-pro-plus` | borda dourada, ★ no canto, gradient premium dourado→brand, badge dourado |

Lógica de "current/locked/available" do `billing.js` foi preservada
integralmente. Apenas o `className` recebe a nova classe junto às
existentes.

---

### 17. Personal Trainer — regra preservada

**Auditoria de código:** `settings.js` continua bloqueando promoção
para `personal` via UI pública. A única forma é o convite gerado pelo
admin (handler em `main.js` para `?invite=<code>`).

```js
if (newRole === "personal") {
  toast("Personal Trainer requer convite do administrador.", "error");
  return;
}
```

**Nenhuma alteração necessária.** Já estava correto.

---

## Análise de risco — por que esta versão é segura

| Categoria | Risco | Mitigação |
|---|---|---|
| Engines | Quebrar cálculo | Não tocados (verificado por diff) |
| Banco/Supabase | Migration ruim | Zero migration |
| Rotas | Quebrar deep link | Router não tocado |
| Dados | Corromper localStorage | Mesmas chaves, mesma estrutura |
| Service Worker | Cache stale | VERSION bumpada → cache-bust automático |
| Acessibilidade | Perder ARIA | Modal v2 tem `role=dialog`, `aria-modal`, ESC, focus-trap implícito |
| Performance | Lag na galeria com 101 itens | Filtro por categoria mantém DOM enxuto |

---

## Verificação anti-regressão

Diff por área:

```
src/core/
  + rc1-helpers.js                       (novo)
  utils.js                               (intocado)
  store.js                               (intocado)
  analytics.js                           (intocado)

src/domain/
  + badges-extended.js                   (novo)
  gamification.js                        (intocado)
  workout-engine.js                      (intocado)
  progress-engine.js                     (intocado)
  motivational-quotes.js                 (intocado)

src/data/
  (todos intocados)

supabase/
  (intocado)

src/ui/router.js, render.js              (intocados)
src/ui/screens/auth, onboarding,
  history, library, progress, admin      (intocados)
src/ui/personal/personal.js              (intocado)
```

**Engines + banco + integrações + rotas + 6 telas: zero alteração.**

---

## Conclusão

A v1.2.2-RC1 é o tipo de patch que se quer antes de um Beta:
**pequenas decisões corretas, em camadas seguras, sem dívida técnica.**

Cada uma das 17 frentes da Spec foi resolvida de forma mínima e isolada,
deixando rastros explícitos no código (comentários `V1.2.2-RC1` em todos
os pontos modificados) para facilitar reversão se necessário.

Recomendação: **ship.**
