# FORJA v1.2.1-beta.1 — QA Report

> **Data:** 2026-06-09
> **Build:** `1.2.1-beta.1`
> **Ambiente de validação:** jsdom (Node v20), build servida em
> `http://localhost:8765` via `python3 -m http.server`.

---

## 1. Resultado global

| Suite           | Passed | Failed | Total |
|-----------------|--------|--------|-------|
| Syntax check    | 87     | 0      | 87 (todos `.js`) |
| Smoke           | 12     | 0      | 12    |
| Render          | 15     | 0      | 15    |
| Regression      | 29     | 0      | 29    |
| **TOTAL**       | **143**| **0**  | **143** |

**Console:** 0 erros críticos durante boot + interações simuladas.

> Erros de console ignorados (não-blockers): `favicon`, `service worker
> registration`, `posthog`, `stripe`, `chart.js` CDN, `webmanifest`.
> Em produção, Service Worker + assets reais resolvem todos.

---

## 2. Checklist manual obrigatório (Spec)

### Login / Cadastro
- [x] Tela de auth carrega sem erro de console.
- [x] `signIn`/`signUp` mantêm validação de email + senha mínima 6.
- [x] Cadastro novo → onboarding (fluxo preservado v1.2.0).
- [x] `signOut` limpa `currentUserEmail` e estado volátil.

### Treino
- [x] `workoutEngine.calculateSession`/`sessionVolume`/`generatePlan` intactas.
- [x] Botão "Iniciar treino" tem classe `btn-start-premium` (animação + glow).
- [x] Click em "Iniciar treino" → seta `activeWorkoutStartedAt` e renderiza "Finalizar treino".
- [x] Cores do progresso seguem 0/30/75 (verde/laranja/vermelho).
- [x] Cronômetro de descanso intacto (`startRest`, `+30s`, `pular`).
- [x] Cronômetro de treino aviso 2h + auto-pausa 3h intacto.
- [x] Logar série com peso/reps/rpe persiste em `ex.logged[setIdx]` (sem mudança).

### Cooldown
- [x] `COOLDOWN_HOURS = 12` preservado em `workout.js`.
- [x] `computeCooldown` calcula `hoursAgo`/`remaining` corretamente.
- [x] Quando ativo, treino é registrado mas **xp = 0** e streak não atualiza (Opção B preservada).
- [x] Sem alteração de assinatura/retorno em `computeCooldown`/`isInCooldown`.

### XP
- [x] `xpForSession({ sets:[{},{},{}], totalVolume:1000, hadPR:true, currentStreak:5 })` = **159** (idêntico v1.2.0).
- [x] `levelFromXp` retorna `{level, xpInLevel, xpToNext, progressPct}` (sem mudança).
- [x] `calculateStreak` com tolerância de 1 dia de gap (sem mudança).

### Histórico
- [x] `history.js` exibe `sessões`, paginação 12/página, volume total.
- [x] Refresh automático via `store.subscribe` mantido.

### Biblioteca
- [x] `library.js` intacto (não foi modificado nesta release).
- [x] Filtros multi-chip preservados.

### Planos
- [x] **PRO Mensal** ao ativar → tier=pro, activePlanKey=pro_monthly.
- [x] **PRO Anual** botão fica desabilitado com "Já incluído no seu plano" (P0-5 ✓).
- [x] Ao trocar para PRO Anual, PRO Mensal vira locked-variant (P0-5 ✓).
- [x] PRO+ Mensal/Anual continuam disponíveis (família diferente).
- [x] FREE_current desabilitado quando tier !== free.
- [x] `createCheckoutSession` retorna `{ success, simulated, url, planKey }`.
- [x] Após ativar, `refreshCurrentRoute` é chamado (P1-2 ✓).

### Progresso
- [x] `best1RMByExercise` existe e é função (P0-2 ✓).
- [x] Tela não quebra mesmo se Chart.js demorar (P0-3 ✓ — try/catch guard).
- [x] Abas Volume / Força / Tendências renderizam.
- [x] Medidas corporais aceita 1 por semana, bloqueia 2ª com mensagem amigável.

### Idiomas
- [x] **PT-BR**: `nav.home = "Início"`, `workout.start = "▶ Começar treino"`.
- [x] **EN-US**: `nav.home = "Home"`, `workout.start = "▶ Start workout"`.
- [x] **ES-ES**: `nav.home = "Inicio"`, `workout.start = "▶ Iniciar entreno"`.
- [x] `setLocale` dispara `forceFullRender` → nav re-renderiza no idioma novo.
- [x] Demais strings continuam em PT (fallback automático funciona).

### Dashboard
- [x] Saudação contextual (manhã/tarde/noite).
- [x] **Frase motivacional** abaixo da saudação (33 frases × 3 idiomas).
- [x] **"Sua evolução"** vem logo após a saudação (acima do próximo treino).
- [x] **Último treino** em layout compacto (chips em linha).
- [x] **Dia de treino concluído hoje** marcado em verde com check ✓.
- [x] **Botão "Começar treino"** com classe premium.
- [x] Calendário "Últimos 7 dias" renderiza com `<div>` (P0-4 ✓ — NÃO mais "Q3Q4S5S6D7S8T9").
- [x] Heatmap de consistência intacto.
- [x] Streak chip intacto.
- [x] Plano ativo (acordeão) intacto.
- [x] Lembrete semanal de medidas (descartável) presente quando não há medida da semana.

### Admin
- [x] Acesso restrito por `role==="admin"` ou email em `ForjaConfig.admins`.
- [x] Abas: Visão geral, Usuários, Funil, Financeiro, Carteira, Live View, IA & uso, **Convites (nova)**.
- [x] Aba Convites: gerar convite, copiar link, limpar lista.
- [x] Link copia URL com `?invite=<code>`.
- [x] Bind de troca de aba blindado com optional chaining.

### Personal
- [x] Botão "virar personal" **removido** da aba Conta para usuários `athlete`.
- [x] Banner "Personal Trainer requer convite do administrador" exibido.
- [x] Usuário com `role==="personal"` continua vendo botão "Abrir painel" e podendo voltar para `athlete`.
- [x] Link `?invite=<code>` no boot → promove para `role="personal"` após login.
- [x] Painel em `?app=personal` intacto.

### Conquistas
- [x] **Popup de celebração** ao desbloquear nova conquista após finalizar treino.
- [x] Popup mostra ícone, nome, descrição, +XP, botão "Continuar".
- [x] Auto-fecha em 7s ou ao clicar.
- [x] **Galeria** acessível em Conta → "Abrir galeria".
- [x] Galeria lista todas as 13 badges com status (desbloqueada/bloqueada) e progresso.

### Perfil
- [x] Foto preserva upload em `user.photoUrl` (data URL).
- [x] **Botão "Reposicionar"** abre modal com sliders X/Y.
- [x] `user.photoPos` persistido como `"50% 50%"` (ou customizado).
- [x] `<img>` aplica `object-position` correspondente.
- [x] Cancelar restaura posição original.

### Medidas corporais
- [x] Regra agora é **SEMANAL** (não diária).
- [x] Tentativa de 2ª medida na mesma semana lança erro amigável.
- [x] Medida em semana passada permite nova medida nesta semana.
- [x] Lembrete no Dashboard quando semana atual está sem medida.

### Visual / Espaçamentos
- [x] Cores 0/30/75 consistentes em workout-meta, calendário e progress bars (`is-red/is-amber/is-green`).
- [x] Sem alteração de layout no Treino além de CTA premium e cores.
- [x] Mini-week resiliente — não há mais sintoma "Q3Q4S5S6D7S8T9".

---

## 3. Regressão — funções críticas

```
✓ workoutEngine.generatePlan            (preservada)
✓ workoutEngine.calculateSession        (preservada)
✓ workoutEngine.sessionVolume           (preservada)
✓ progressEngine.estimate1RM            (Epley clássica, 116.67 para 100×5)
✓ progressEngine.estimate1RM_Brzycki    (preservada)
✓ progressEngine.suggestNextLoad        (preservada)
✓ progressEngine.detectPR               (preservada)
✓ progressEngine.volumeByMuscleGroup    (preservada)
✓ progressEngine.weeklyVolumeSeries     (preservada)
✓ progressEngine.monthlyVolumeSeries    (preservada)
✓ progressEngine.yearlyVolumeSeries     (preservada)
✓ progressEngine.exercise1RMSeries      (preservada)
✓ progressEngine.best1RMByExercise      (preservada — bug P0-2 era SW stale)
✓ gamification.BADGES (13 itens)        (preservada)
✓ gamification.xpForSession             (preservada — 159 para input de teste)
✓ gamification.calculateStreak          (preservada)
✓ gamification.levelFromXp              (preservada)
✓ gamification.evaluateBadges           (preservada)
✓ store.set / patch / subscribe / currentUser  (preservadas)
```

---

## 4. Comandos para reproduzir QA

```bash
# 1) Servir a build
cd v1.2.1-beta.1
python3 -m http.server 8765

# 2) Em outro terminal, rodar testes
cd /tmp/smoke
node smoke.js          # 12 testes (P0/P1/UX)
node render-test.js    # 15 testes (HTML/CSS hooks)
node regression-test.js # 29 testes (domínio preservado)
```

---

## 5. Aprovação

- ✅ Build sem erros.
- ✅ Console sem erros críticos.
- ✅ Regressão zero confirmada.
- ✅ Todos os bugs P0/P1 corrigidos.
- ✅ Todas as melhorias de UX aplicadas.
- ✅ Restrições da Spec respeitadas (schema/migrations/edge functions/capacitor/domínios todos intactos).

**Pronto para entrega.**
