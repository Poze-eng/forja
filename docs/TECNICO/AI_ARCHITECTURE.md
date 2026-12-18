# FORJA — AI Architecture

**Versão do documento:** 1.2.2-RC2.14 (em preparação; produção continua na RC2.13)
**Status:** Edge Function e controles de cota/orçamento da RC2.13 estão publicados no Supabase. `OPENAI_API_KEY` ainda não está configurada; RC2.14 adiciona uma checagem de email confirmado no caminho Admin e depende de configurar confirmação/SMTP e aplicar migration 011 antes de publicar.

Este documento explica **onde a IA atua, quando, em quais telas, quais funções usam IA, quais usam heurísticas, fallbacks, custo estimado e fluxo completo** no FORJA.

Para uma explicação em linguagem de apresentação/entrevista, consulte [Explicação IA](./explicação%20IA.md).

---

## 1. Visão geral

A IA do FORJA opera em **três camadas**, da mais leve para a mais cara:

| Camada | Responsável | Onde | Custo |
|--------|-------------|------|-------|
| **L1 — Heurísticas determinísticas** | `workout-engine.js` + `progress-engine.js` | 100% client-side | Zero |
| **L2 — Simulador local "AI"** | `Forja.workoutEngine.generatePlan({ strategy: "ai_simulator" })` | Client-side | Zero |
| **L3 — Edge Function real (OpenAI)** | `supabase/functions/generate-workout` | Servidor | ~$0.002–0.01 por geração |

A configuração ativa de cada camada vive em `config/app-config.js`:

```js
ai: {
  planGeneratorMode: "edge_function",
  fallbackToLocalSimulator: true,          // somente quando a IA ainda não está configurada/indisponível
  allowInitialPlanWithoutQuota: true,      // Primeiro plano não consome quota
  realPlannerEdgeFunction: "generate-workout",
}
```

Erros do provedor, resposta inválida e falha ao salvar o plano são exibidos como falha; não viram um sucesso simulado. O modo local é usado apenas quando o servidor informa que a integração ainda não está configurada ou disponível.

### Ativar a geração real

1. Inserir `OPENAI_API_KEY` diretamente nos secrets do Supabase; nunca no frontend, chat ou `app-config.js`.
2. O teto mensal padrão é US$ 10 (`OPENAI_MONTHLY_BUDGET_USD`), com reserva conservadora de US$ 0,05 por tentativa. Só altere o teto deliberadamente pelo secret do Supabase.
3. As migrations 009 e 010 criam a reserva transacional de orçamento e impedem o cliente de alterar o tier no perfil. A Edge Function autentica o usuário, aplica a cota semanal no servidor, valida a estrutura da resposta e registra o plano.
4. Após cadastrar a chave, realizar uma geração controlada com uma conta de QA e conferir custos, limites e resultado antes de divulgar a IA como ativa.

**Ação manual pendente:** cadastrar `OPENAI_API_KEY` nos secrets do projeto Supabase. Não cole a chave no chat. Até isso ser feito, a experiência permanece funcional via simulador local e não consome créditos OpenAI.

---

## 2. Onde a IA entra (por tela)

### 2.1 Onboarding (`src/ui/screens/onboarding.js`)
- **Última etapa** ("Restrições e lesões") tem o card amarelo:
  > 🧠 Suas respostas vão alimentar a IA para gerar um plano personalizado.
- Ao clicar em **"Gerar meu plano com IA"**, chama `repository.generateWorkoutPlanWithAI({ initial: true })`.
- Em modo local: simulador L2 retorna um plano em <100ms.
- Em modo Supabase: chama L3. Sem a chave configurada, usa L2; falhas de geração reais são informadas sem mascaramento.

### 2.2 Conta (`src/ui/screens/settings.js`)
- Botão **"Gerar plano por IA"** dispara nova geração (consome 1 cota IA semanal no plano PRO).

### 2.3 Workout (`src/ui/screens/workout.js`)
- Função `hydrateSuggestions()` chama `progressEngine.suggestNextLoad(history, target)` para cada exercício.
- Mostra a sugestão **"💡 Sugestão de carga: 82.5 kg × 8 reps"** dentro do card do exercício.
- **Esta sugestão é heurística L1** (não chama OpenAI). Combina:
  - Última carga registrada do exercício
  - RPE médio das últimas séries
  - Faixa de reps alvo (8-12 hipertrofia, 5-8 força, 10-15 condicionamento)

### 2.4 Progresso (`src/ui/screens/progress.js`)
- 1RM estimado usa fórmula **Epley** (`progressEngine.estimate1RM`).
- Indicador de confiança (V1.2.0):
  - < 3 pontos = "Estimativa baseada em poucos dados"
  - 3-9 pontos = "Confiança média"
  - ≥ 10 pontos = "Alta confiança"

### 2.5 Calendário / Dashboard
- **Não usam IA**. Apenas agregam dados locais.

---

## 3. Funções que usam IA vs heurísticas

### Heurísticas (sem custo)

| Função | Local | Lógica |
|--------|-------|--------|
| `progressEngine.estimate1RM` | progress-engine.js | Fórmula Epley: `weight × (1 + reps/30)` |
| `progressEngine.estimate1RM_Brzycki` | progress-engine.js | `weight × 36 / (37 - reps)` |
| `progressEngine.suggestNextLoad` | progress-engine.js | Lógica de step ±2.5/5kg baseada em RPE e reps |
| `progressEngine.detectPR` | progress-engine.js | Compara 1RM atual vs histórico |
| `workoutEngine.generatePlan` (strategy: `motor_local`) | workout-engine.js | Templates A/B/C/D/E com filtros por equipamento |
| `gamification.calculateStreak` | gamification.js | Conta dias consecutivos (tolerância 1 dia) |
| `gamification.xpForSession` | gamification.js | Base 80 + 8/set + volume + bônus PR/streak |

### "IA" (simulador local)

| Função | Local | O que faz |
|--------|-------|-----------|
| `workoutEngine.generatePlan(profile, { strategy: "ai_simulator" })` | workout-engine.js | Mesma engine, mas marca `source: "simulador_local_ia"`. Equivalente ao real planner para fins de UI. |

### IA real (servidor)

| Função | Local | O que faz |
|--------|-------|-----------|
| `supabaseRepository.generateWorkoutPlanWithAI` | supabase-repository.js | Invoca Edge Function `generate-workout` que chama OpenAI |
| `supabase/functions/generate-workout/index.ts` | Edge Function (Deno) | Monta prompt com profile do usuário e retorna plano estruturado |

---

## 4. Fluxo completo (passo a passo)

### Caso A — Geração inicial no onboarding (Supabase)

```
1. Usuário completa 8 etapas do onboarding.
2. Click "Gerar meu plano com IA" → onboarding.js:bind() → submit handler.
3. persistInputs(user) — salva profile localmente.
4. repository.generateWorkoutPlanWithAI({ initial: true }) → supabase-repository.js
5. `initial=true` só permite a primeira geração sem cota, se ainda não houver plano ativo.
6. invokeEdge("generate-workout") → POST /functions/v1/generate-workout
7. Edge Function autentica o usuário, lê o perfil, aplica entitlement/quota e reserva o orçamento.
8. Se a chave existir, chama OpenAI, valida o schema e persiste o plano. Sem a chave, devolve erro explícito que autoriza o fallback local.
9. Client atualiza `user.activePlan` e mostra o plano; falhas reais de provedor/persistência são informadas, sem fallback silencioso.
```

### Caso B — Geração inicial em modo local (sem Supabase)

```
1-3 idêntico ao Caso A.
4. localRepository.generateWorkoutPlanWithAI({ initial: true }).
5. workoutEngine.generatePlan(profile, { strategy: "ai_simulator" }).
6. Retorna { plan, simulated: true, source: "simulador_local_ia" }.
7. Plano salvo em localStorage.
8. Toast: "Plano gerado (simulador local)."
```

### Caso C — Sugestão de carga durante treino

```
1. Workout screen carrega → hydrateSuggestions(user).
2. Para cada exercício do dia:
   a. repository.getExerciseHistory(name, 20) — busca últimas 20 séries.
   b. progressEngine.suggestNextLoad(history, target):
      - Se sem histórico: começa conservador (lastWeight ou 20kg).
      - Se faixa fechada com RPE ≤ 8: +2.5/+5 kg.
      - Se RPE ≥ 9.5 ou reps abaixo da faixa: -2.5/-5 kg (deload).
      - Se reps no meio da faixa: mantém peso, +1 rep.
   c. Renderiza chip azul "💡 Sugestão de carga: ..." no card.
```

---

## 5. Fallbacks

| Cenário | Comportamento |
|---------|---------------|
| Chave OpenAI ausente ou serviço de IA ainda não configurado | Fallback explícito para o simulador local, marcado como simulado. |
| Timeout, erro do provedor, resposta inválida ou erro ao salvar | Erro explícito; não apresenta plano simulado como resultado da IA. |
| Quota IA esgotada (FREE: 0/semana) | Mensagem clara: "Sem gerações de IA no plano FREE. Faça upgrade." |
| Sem histórico para sugestão de carga | Sugere `lastWeight || 20kg` × 8 reps com texto: "Comece conservador e refine após a primeira sessão." |
| Modo offline (PWA) | Plano cached + simulador local funcionam normalmente. Sync ocorre ao voltar. |

---

## 6. Custo estimado

O custo efetivo depende do tamanho do plano e dos preços ativos na OpenAI. O servidor estima pelos tokens reportados pelo provedor, usando por padrão US$ 0,15/M tokens de entrada e US$ 0,60/M de saída. Cada tentativa reserva US$ 0,05 e o teto mensal padrão é US$ 10. Conferir a fatura do provedor: estimativas não são garantia de cobrança máxima.

### Sugestões de carga (heurísticas)
- **Custo zero**. Executadas client-side em <5ms.

---

## 7. Roadmap IA pós-V1.2.0

| Fase | Funcionalidade | Camada | Quando |
|------|---------------|--------|--------|
| F1 | Chat com personal IA (já tem quota PRO+) | L3 (OpenAI streaming) | V1.3.0 |
| F2 | Análise de form com vídeo do usuário | L3 (vision API) | V1.4.0 |
| F3 | Relatório semanal personalizado | L3 (edge function `weekly-report` — já existe stub) | V1.3.0 |
| F4 | Sugestão de deload por fadiga acumulada | L1 (heurística usando volumeByMuscleGroup) | V1.2.x |
| F5 | Predição de plateau via ML | L3 (modelo dedicado) | V2.0 |

---

## 8. Segurança e privacidade

- **Nenhum dado do usuário sai do device em modo local**.
- Em modo Supabase, o servidor envia à OpenAI apenas objetivo, nível, dias disponíveis, equipamento e restrições necessárias; senhas nunca são enviadas.
- A autorização é verificada no servidor; o tier do perfil não pode ser alterado pelo cliente.
- Reservas de orçamento e tokens ficam em tabela privada; prompts não são persistidos.
- Consulte as políticas e retenção atuais do provedor antes de ativar a chave. Não prometa que dados não serão usados para treinamento sem confirmar o contrato/configuração da conta.

---

## 9. Como mudar o provedor de IA

Hoje: OpenAI. Para trocar (Anthropic, Gemini, modelo open-source via Together AI):

1. Edite `supabase/functions/generate-workout/index.ts`.
2. Mude o endpoint + headers.
3. Mantenha o **schema de resposta** (`{ plan: { days: [...], coachNotes: [...] } }`).
4. UI não precisa ser tocada (zero acoplamento).

---

**Última atualização:** V1.2.2-RC2.14 (local, não publicado) — endurecimento do acesso administrativo pendente de configuração e aplicação no Supabase; chave OpenAI ainda pendente.
