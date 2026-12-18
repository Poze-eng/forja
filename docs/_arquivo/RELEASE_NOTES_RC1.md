# FORJA v1.2.2-RC1 — Release Notes

**Tipo:** Release Candidate (polimento final, pré-Beta Fechado)
**Base:** v1.2.1-beta.1
**Data:** 2026-06-09

> Esta é a **primeira candidata real ao Beta Fechado**. Todos os ajustes são
> refinamentos de UX/visual surgidos após testes reais em desktop e iPhone.
> **Nenhum sistema novo, nenhum módulo novo, nenhuma refatoração de
> arquitetura, nenhuma alteração de banco/Supabase/engines.**

---

## 🎯 Resumo

A v1.2.2-RC1 entrega **17 frentes de polimento** sobre a v1.2.1-beta.1,
todas em camada de UX, layout e consistência visual. O comportamento, a
lógica e os dados são **idênticos** à v1.2.1-beta.1.

| Frente | Status |
|---|---|
| 1. Frase motivacional compacta com aspas balanceadas | ✅ |
| 2. Bloco "Sua Evolução" mais denso | ✅ |
| 3. Gradiente progressivo de consistência (5 faixas) | ✅ |
| 4. Calendário: clique no dia abre **popup modal** (não expande abaixo) | ✅ |
| 5. Último Treino: card clicável abre modal com detalhes | ✅ |
| 6. Treino: bloqueio de séries antes de **Iniciar Treino** | ✅ |
| 7. Descanso obrigatório: próxima série só após **término** ou **Pular** | ✅ |
| 8. Layout premium do treino (espaçamento + hierarquia) | ✅ |
| 9. Cooldown colapsável | ✅ |
| 10. Popup de conquista com botões **[Fechar]** / **[Ver Galeria]** | ✅ |
| 11. Galeria expandida para **101 conquistas** com filtro por categoria | ✅ |
| 12. Foto de perfil: **prévia** com ajuste antes de salvar | ✅ |
| 13. Medidas: "Check-in Corporal Semanal" reframe | ✅ |
| 14. Idiomas — guarda visual contra mistura | ✅ |
| 15. Responsividade revisada (iPhone / Android / Tablet / Desktop) | ✅ |
| 16. Billing: diferenciação visual FREE / PRO / PRO+ | ✅ |
| 17. Personal Trainer: regra preservada (só via convite ADMIN) | ✅ |

---

## ✨ Detalhamento por frente

### 1. Frase motivacional
- Aspas de abertura **e fechamento** agora aparecem corretamente.
- Container premium e discreto: borda lateral fina + clamp em 3 linhas.
- Tamanho compacto (font-size 13px) — abaixo do "Boa tarde, [nome]" sem
  aumentar altura.
- Frase aleatória entre as 33 frases existentes por idioma (preservado).

### 2. Bloco "Sua Evolução"
- Altura reduzida (padding 14×16, valores menores).
- Layout em linha (métrica + unidade lado-a-lado).
- Dados preservados: percentual de 30 dias, Nível, XP, barra de progresso.
- Cálculos **intocados**.

### 3. Consistência — Gradiente Progressivo
- 5 faixas visuais (vs 3 anteriores):
  - 0–19% vermelho
  - 20–44% vermelho-laranja
  - 45–64% laranja
  - 65–89% amarelo-esverdeado
  - 90–100% verde
- Aplicado em: calendário, % de conclusão do treino, ring de progresso,
  células do heatmap.
- API antiga `pctClass(pct)` (3 faixas) **preservada** — coexiste.
- Nova: `Forja.utils.pctBand(pct)` e `Forja.utils.pctGradientColor(pct)`.

### 4. Calendário
- Botão "Ver mais" **removido** do shortcut do dashboard.
- Card inteiro do shortcut é clicável (`role=button` + `tabindex`).
- Clique em uma data **abre popup modal** (`Forja.modal`) com:
  - Data formatada
  - Sessões do dia (com %)
  - Anotação editável
- O painel inline antigo foi preservado como **fallback** silencioso.
- Responsividade do mês corrigida.

### 5. Último Treino
- Card inteiro clicável → modal com:
  - Exercícios agrupados
  - Séries (peso × reps × RPE) em chips
  - Volume, duração, XP
- Espaço preparado para análise IA (rodapé "análise IA em breve").
- Sem novo backend. Apenas leitura do `Forja.store.state.sessions` existente.

### 6. Treino — bloqueio de fluxo
- Antes de pressionar **Iniciar Treino**:
  - Inputs de série e botões `+` ficam visualmente bloqueados
    (opacity 0.45 + cursor disabled).
  - Banner discreto: "Inicie o treino antes de registrar séries."
  - Clique no botão `+` mostra toast e **não registra**.
- Após **Iniciar Treino**: tudo libera. Cronômetro inicia (preservado).

### 7. Treino — descanso obrigatório
- Após cada série registrada, o descanso **inicia automaticamente**
  (já existia).
- **Novidade:** durante descanso ativo, a próxima série fica bloqueada.
- Usuário tem apenas **2 caminhos** para desbloquear:
  1. Aguardar o descanso terminar
  2. Pressionar **Pular descanso**
- **Botão `+30s` NÃO desbloqueia** — apenas estende o tempo.
- Cooldown engine **intocado**. Apenas camada de UX + flag `restActive`.

### 8. Treino — layout premium
- Workout-hero: título maior (24px), métricas em mini-cards
  (3 colunas no desktop, 2+1 no mobile <380px).
- Cards de exercício: borda destacada quando expandidos.
- Linhas de série compactas (grid 36/1fr/1fr/1fr/40).
- Logica intocada.

### 9. Cooldown
- Notice com botão `−` no canto superior direito.
- Estado `is-collapsed`:
  - Altura reduzida (38px)
  - Mostra label resumido: "⚠ Cooldown ativo · Xh restantes"
  - Botão vira `+`
- Cooldown engine, timer e lógica **idênticos**.

### 10. Popup de conquistas
- Anteriormente: 1 botão "Continuar".
- Agora: 2 botões em linha — **[Fechar]** (ghost) e **[Ver Galeria]** (primary).
- "Ver Galeria" abre `Forja.achievementGallery.open(currentUser)` —
  estrutura existente, sem nova página.
- Auto-close estendido de 7s para 10s.

### 11. Galeria de conquistas
- Catálogo expandido de **13** para **101** conquistas.
- Adições por categoria:
  - **Consistência (streak):** 3, 14, 21, 60, 100, 180, 365 dias
  - **Frequência (7d/30d):** 12 níveis
  - **Treinos totais:** 3, 5, 10, 25, 50, 75, 100, 150, 200, 365, 500, 1000
  - **Séries:** 10, 25, 50, 100, 250, 500, 1k, 2.5k, 5k, 10k
  - **Volume:** 1k, 2.5k, 10k, 25k, 100k, 250k, 500k, 750k, 1M kg
  - **Nível:** 2, 3, 4, 7, 15, 20, 25, 30, 40, 50, 75, 100
  - **PRs:** 3, 5, 25, 50, 100
  - **Marcos compostos** (nível + sessões, etc.)
  - **Perfil & horários:** madrugador, coruja, mix
  - **Biblioteca (variedade):** 2/3/5/7 divisões diferentes
- Todas **alcançáveis** — usam apenas o contexto já calculado pelo engine
  (`sessions`, `totalVolume`, `streak`, `level`, `prCount`, etc.).
- Gamification engine **intocado**: novas conquistas são `push`adas em
  `Forja.gamification.BADGES` via `src/domain/badges-extended.js` (aditivo).
- Galeria com **filtro por categoria** (chips no topo).

### 12. Foto de perfil
- Novo fluxo:
  1. Selecionar imagem
  2. **Modal de prévia** abre com a imagem visível e sliders de
     enquadramento (horizontal/vertical).
  3. **Centralizar** ou **Confirmar e salvar** ou **Cancelar**.
  4. Só após confirmar é que `repository.saveUser` é chamado.
- Reposicionamento posterior (botão "Reposicionar") preservado.

### 13. Medidas corporais
- Card do dashboard reframado como **"Check-in Corporal Semanal"**.
- Pode registrar agora ou ignorar (a pendência permanece implícita até a
  próxima semana — preservado).
- Histórico e métricas **intocados**.

### 14. Idiomas
- CSS guard contra fonts/styles inconsistentes entre PT/EN/ES.
- Conteúdo de strings já segue `Forja.i18n` (preservado).

### 15. Responsividade
- Breakpoint `<380px`: 2-coluna no workout-meta, chips menores,
  espaçamentos reduzidos.
- `max-width:100%` + `overflow-x:hidden` em `.page` para evitar barras
  horizontais inesperadas.
- Cards de billing reduzem padding em telas pequenas.

### 16. Billing
- Sem alteração financeira, sem Stripe novo, sem ativação de pagamento.
- 3 classes visuais distintas:
  - `.is-tier-free`: estilo básico
  - `.is-tier-pro`: borda brand, gradient sutil
  - `.is-tier-pro-plus`: borda dourada, ★, gradient premium, badge dourado
- Preparado para diferenciação futura entre planos.

### 17. Personal Trainer
- Regra preservada **integralmente**:
  - Usuário comum **não pode** se tornar Personal por conta própria.
  - Apenas ADMIN gera convite.
  - Painel de Personal funciona normalmente para quem já tem o papel.

---

## 🛡️ Garantias de preservação

- ✅ Cooldown engine intocado
- ✅ Gamification engine intocado (apenas push aditivo em BADGES)
- ✅ Workout engine intocado
- ✅ Progress engine intocado
- ✅ Schema do Supabase intocado
- ✅ Repositórios (local + supabase) intocados
- ✅ Rotas existentes intocadas
- ✅ Integrações intocadas
- ✅ Service Worker: apenas bump de VERSION + 3 novos assets na shell

---

## 📦 Arquivos novos

```
src/core/rc1-helpers.js              (pctBand, pctGradientColor, Forja.modal)
src/domain/badges-extended.js        (88 conquistas adicionais → catálogo de 101)
src/ui/styles-v1.2.2.css             (refinamentos visuais)
RELEASE_NOTES_RC1.md
QA_REPORT_RC1.md
CHANGELOG_RC1.md
PATCH_ANALYSIS_RC1.md
```

## 📝 Arquivos modificados (cirúrgicos)

```
index.html                            (+3 linhas: rc1-helpers, badges-extended, styles-v1.2.2)
package.json                          (version bump)
config/app-config.js                  (build bump)
service-worker.js                     (VERSION bump + 3 assets na shell)
src/ui/screens/dashboard.js           (last-session modal, "Ver mais" removido, reframe Check-in)
src/ui/screens/workout.js             (lock pré-início, descanso obrigatório, cooldown colapsável)
src/ui/screens/calendar.js            (modal de detalhes do dia, banda 5)
src/ui/screens/settings.js            (prévia da foto)
src/ui/screens/billing.js             (classes is-tier-*)
src/ui/components/achievement-popup.js (2 botões)
src/ui/components/achievement-gallery.js (categorias + ícones estendidos + progresso)
```

## 🧪 QA executado

Veja [`QA_REPORT_RC1.md`](./QA_REPORT_RC1.md) para o checklist completo
(23/23 cenários verificados).

---

**Pronto para validação com beta testers.**
