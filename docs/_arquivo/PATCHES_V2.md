# FORJA — Patches Aplicados (Plano V2)

Resumo dos patches mínimos aplicados sobre a v4. Sem reescrita, sem redesign, sem reestruturação.

---

## P2 — Cronômetro só inicia ao clicar "Iniciar Treino"
- **Arquivo:** `src/ui/screens/workout.js`
- **Função:** `view()` + `bind()`
- **Linhas:** 36 (var `isStarted`), 54 (header meta "Não iniciado"), 81–86 (botão Iniciar/Finalizar), 277–289 (handler `#wo-start` + condicional do `startWorkoutTimer`)
- **Motivo:** Antes o `bind()` chamava `Forja.store.set({ activeWorkoutStartedAt })` automaticamente ao abrir a tela. Agora só ao clicar **Iniciar treino**. Display mostra "—" e "Não iniciado" até o usuário começar.

## P3 / P9 — Responsividade 320–480 px
- **Arquivo:** `src/ui/styles.css`
- **Linhas:** append no final do arquivo (blocos `@media (max-width: 480px)` e `@media (max-width: 359px)`)
- **Motivo:** Ajustar densidade de `workout-meta`, `day-tabs`, `grid-3/4`, `bottom-nav`, `library-grid` em telas pequenas. **Anti-overflow horizontal global** (`html, body { overflow-x: hidden }`). Sem alterar design.

## P4 — Pesquisa de exercícios em tempo real
- **Arquivo:** `src/ui/screens/library.js`
- **Função:** `bind()`
- **Linhas:** 65–96
- **Motivo:** Antes o `input` disparava `store.set` → render completo → input perdia foco. Agora atualiza apenas o `innerHTML` da `.library-grid` e do contador `[data-lib-count]` sem passar pelo store. Debounce de 80 ms. Compatível com paginação existente.

## P5 — Popup/timer de descanso consistente
- **Arquivo:** `src/ui/screens/workout.js`
- **Função:** `startRest()`
- **Linhas:** ~352–400
- **Motivo:** Antes a função fazia `host.outerHTML = ...` a cada tick (1 s), destruindo/recriando o nó e re-bindando handlers — causa dos botões "Pular"/"+30s" intermitentes. Agora cria a estrutura **uma vez** e atualiza apenas `textContent` da `.time`. Visual idêntico, comportamento estável.

## P6 — Biblioteca de mídia própria (sem dependência externa)
- **Arquivos novos:**
  - `src/data/exercise-media-map.json` — mapeamento Nome → `{ imageUrl, videoUrl? }`
  - `src/data/exercise-media-loader.js` — fetch do JSON e exposição em `Forja.exerciseMediaMap`
  - `public/exercises/` — pasta vazia (você popula com `.webp`)
- **Arquivo alterado:** `src/domain/workout-engine.js`
  - **Função:** `mediaForExercise()`
  - **Linhas:** 36–57
  - **Motivo:** Prioridade 1 = map local; prioridade 2 (fallback) = catálogo wger. Adicione imagens em `public/exercises/` e o app usa automaticamente.
- **Arquivo alterado:** `index.html` — inclusão do loader entre `wger-catalog.js` e `local-repository.js`

## P7 — Registro de séries compacto + RPE opcional
- **Arquivo:** `src/ui/screens/workout.js`
  - **Função:** `setRow()` + handler `[data-log]` em `bind()`
  - **Linhas:** 145–172 (setRow), 190–215 (handler captura RPE)
  - **Motivo:** Versão compacta `S1 80kg × 8 (RPE 8)` para séries concluídas. Input RPE adicionado (opcional, 1–10). Estrutura `data-set-input`/`data-log` preservada → compatibilidade total.
- **Arquivo:** `src/ui/styles.css`
  - **Linhas:** novo bloco `.ex-set-row.compact` e `.ex-set-row.compact.done`
  - **Motivo:** Suporte visual à linha mais densa sem mexer no resto do design.

## P8 — i18n (estrutura preparada, sem troca ativa)
- **Arquivos novos:**
  - `src/i18n/pt-BR.js` (locale padrão)
  - `src/i18n/en-US.js`
  - `src/i18n/es-ES.js`
- **Motivo:** Estrutura `Forja.i18n[locale]` e helper `Forja.t("nav.home")` disponíveis. **Sem troca ativa** — telas continuam usando strings inline em pt-BR. Próximo passo (V3 quando você quiser): migrar strings gradualmente para `Forja.t(...)`.

## P1 — Stripe (revisão + documentação)
- **Não alterado em código** (conforme regra "não alterar layout da tela de planos").
- **Doc:** `docs/STRIPE_SETUP.md` — onde inserir chaves, price IDs, como testar, como ir pra produção, checklist final.

## P10 — Roadmap Coach Mode (apenas doc)
- **Doc:** `docs/ROADMAP_COACH_MODE.md` — roles, tabelas futuras, fluxos, pré-requisitos. Banco **não foi alterado**.

## P11 — Programa de Afiliados (apenas doc)
- **Doc:** `docs/AFFILIATE_PROGRAM.md` — modelo 65%, tracking, regras, fluxo de pagamento, métricas.

## P12 — Material comercial (apenas doc)
- **Doc:** `docs/PARTNERSHIP_PROPOSAL.md` — proposta para personais, influenciadores e academias.
- **Doc:** `docs/WHATSAPP_PARTNERSHIP_TEMPLATE.md` — 5 templates de prospecção prontos.

---

## ❌ O que NÃO foi alterado
- Arquitetura geral
- Store (`src/core/store.js`)
- Repositórios (`src/data/local-repository.js`, `src/data/supabase-repository.js`)
- Schema do banco (nenhuma migration nova)
- Design da tela de planos
- Visual do popup de descanso
- Layout principal das demais telas
- Frameworks/libs externas
- Service Worker / Manifest PWA
- Capacitor config
- Edge Functions existentes
