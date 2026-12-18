# CHANGELOG — v1.2.2-RC1

> Patch de polimento final. Aditivo. Zero alterações em engines, banco
> ou Supabase.

## [1.2.2-RC1] — 2026-06-09

### Added (arquivos novos)
- `src/core/rc1-helpers.js`
  - `Forja.utils.pctBand(pct)` — classe CSS em 5 faixas
    (`is-red`, `is-red-orange`, `is-amber`, `is-amber-green`, `is-green`)
  - `Forja.utils.pctGradientColor(pct)` — cor RGB interpolada
  - `Forja.modal.open({ title, html, footer, onClose, maxWidth })` —
    modal genérico v2 com backdrop, ESC, fade-in
- `src/domain/badges-extended.js`
  - 88 conquistas adicionais (total: **101**), todas alcançáveis e
    usando apenas o contexto já calculado pelo `gamification.evaluateBadges`
- `src/ui/styles-v1.2.2.css`
  - Refinamentos visuais aditivos sobre `styles-v1.2.0.css` e
    `styles-v1.2.1.css`

### Added (features)
- **Dashboard:** modal de detalhes do último treino (clique no card inteiro)
- **Dashboard:** Check-in Corporal Semanal (reframe do lembrete de medidas)
- **Calendar:** modal popup ao clicar em uma data (não expande mais
  abaixo da grade)
- **Workout:** banner "Inicie o treino antes de registrar séries"
- **Workout:** bloqueio visual de séries antes de Iniciar Treino
  (`data-workout-locked`)
- **Workout:** bloqueio da próxima série durante descanso ativo
  (`data-resting`) — só desbloqueia ao término natural ou
  pressionar "Pular descanso"
- **Workout:** notice de cooldown colapsável (`data-cooldown-toggle`)
- **Achievement popup:** botão "Ver Galeria" abre a galeria existente
- **Achievement gallery:** filtro por categoria (11 chips, incluindo "Todas")
- **Settings:** modal de prévia da foto com sliders de enquadramento
  antes de salvar
- **Billing:** 3 classes visuais distintas por tier (FREE / PRO / PRO+)

### Changed
- `index.html`: versão para `1.2.2-RC1`; +3 includes
  (`rc1-helpers.js`, `badges-extended.js`, `styles-v1.2.2.css`)
- `package.json`: versão para `1.2.2-RC1`
- `config/app-config.js`: build para `1.2.2-RC1`
- `service-worker.js`: VERSION para `forja-v1.2.2-rc1`; SHELL_ASSETS
  +3 entradas
- `src/ui/screens/dashboard.js`:
  - Remove pill "Ver mais" do shortcut do calendário
  - Card de último treino vira clicável (abre modal)
  - Reframe do lembrete: "Check-in Corporal Semanal"
- `src/ui/screens/workout.js`:
  - Atributo `data-workout-locked` no `.page`
  - Banner de bloqueio quando treino não iniciado
  - Flag `restActive` e atributo `data-resting`
  - Handler de `[data-log]` rejeita registro se treino não iniciado
    ou se há descanso ativo
  - Cooldown notice ganha botão de colapso e label resumido
  - Renomeia "Pular" para "Pular descanso"
- `src/ui/screens/calendar.js`:
  - `colorClass()` usa `pctBand` (5 faixas), com fallback para `pctClass`
  - `renderDayPanel()` agora usa `Forja.modal.open()` quando disponível;
    painel inline preservado como fallback
- `src/ui/screens/settings.js`:
  - Upload de foto não salva imediatamente; abre `openPhotoPreviewModal`
    com sliders. Salva só após confirmar.
- `src/ui/screens/billing.js`:
  - Cada card recebe classe `is-tier-<tier>`
- `src/ui/components/achievement-popup.js`:
  - 2 botões em linha: `[Fechar]` (ghost) e `[Ver Galeria]` (primary)
  - "Ver Galeria" chama `Forja.achievementGallery.open(currentUser)`
  - Auto-close: 7s → 10s
- `src/ui/components/achievement-gallery.js`:
  - Mapa de ícones expandido para 100+ códigos
  - Função `progressFor()` cobre todas as conquistas estendidas
  - Adiciona barra de categorias com filtro

### Preserved (intocado)
- `src/domain/workout-engine.js`
- `src/domain/progress-engine.js`
- `src/domain/gamification.js`
- `src/domain/motivational-quotes.js`
- `src/data/local-repository.js`
- `src/data/supabase-repository.js`
- `src/core/utils.js`
- `src/core/store.js`
- `src/core/analytics.js`
- `supabase/migrations/**`
- `supabase/functions/**`
- `src/ui/router.js`
- `src/ui/render.js`
- `src/ui/screens/auth.js`, `onboarding.js`, `history.js`, `library.js`,
  `progress.js`, `admin.js`
- `src/ui/personal/personal.js`

### Removed
- Nada removido.

### Fixed
- Aspas de fechamento na frase motivacional (`::after` com `”`)
- Overflow horizontal em telas `<380px` (`.page { overflow-x: hidden }`)
- "Mudança brusca" de cor no consistência: gradiente de 5 faixas
  no lugar de 3
- Cooldown notice ocupando espaço excessivo: agora pode colapsar

### Security
- Sem mudanças. Política Personal-via-convite preservada
  (apenas ADMIN gera convite).

### Database / Supabase
- Sem alterações.

### Migration notes
- Nenhuma migration necessária.
- Service Worker bumpa VERSION → assets antigos serão evictados na próxima
  ativação. Recomendar `Cmd+Shift+R` (desktop) ou fechar/abrir o
  app instalado (PWA).
- `localStorage` permanece compatível (mesmas chaves).

### Compatibilidade
- Compatível com contas v1.2.0 e v1.2.1-beta.1 sem migração.
- Usuários sem `activePlanKey` continuam funcionando (regra de fallback
  preservada no `billing.js`).
- Usuários sem `photoPos` continuam centralizados (50% 50% default).
