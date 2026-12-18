# FORJA v1.2.0 — QA Checklist de Regressão

Use este checklist em iPhone (Safari) ou Android (Chrome) **e** em desktop antes de liberar para beta.

---

## 🟢 Smoke test (5 min — obrigatório antes de qualquer release)

- [ ] App abre sem tela branca em mobile
- [ ] App abre sem tela branca em desktop
- [ ] Login funciona com conta existente da v1.1.1-p3
- [ ] Dashboard mostra dados antigos sem erro
- [ ] Iniciar treino funciona
- [ ] Finalizar treino salva sem erro

---

## 🐛 Bugs corrigidos — verificar fix

### BUG 01 — Medidas corporais

- [ ] Em Progresso → "Nova medida corporal", preencher peso e clicar Salvar
- [ ] A nova medida aparece **imediatamente** na lista "Histórico corporal" (sem trocar de aba)
- [ ] Tentar salvar outra medida no mesmo dia → erro claro: "Você já registrou uma medida hoje"
- [ ] Em outro dia, salvar funciona normalmente

### BUG 02 — Percentual de treino

- [ ] Iniciar treino com plano de 5 exercícios × 4 séries cada (20 séries totais)
- [ ] Registrar 1 série → % no header deve mostrar `~5%` (não 25% como antes)
- [ ] Registrar 5 séries → `~25%` (não 100%)
- [ ] Registrar 20 séries → `100%` verde
- [ ] Cores: vermelho 0%, laranja 1-99%, verde 100%
- [ ] No Calendário, dias com sessões parciais devem mostrar % correto

---

## 📱 Mobile-first

### Topo
- [ ] Em mobile (< 900px): topbar superior **não aparece** (sem logo/plano/sair fixos)
- [ ] Em desktop (≥ 900px): topbar tradicional com logo + tier + sair
- [ ] Pull-to-refresh: arrastar pra baixo no topo, logo FORJA aparece
- [ ] Soltar com >72px → recarrega dados (não recarrega página)
- [ ] Soltar com <72px → animação volta sem recarregar

### Bottom nav
- [ ] 5 itens: Início · Treino · Exercícios · Progresso · Conta
- [ ] Cada item ≥ 44px de altura clicável (medir com inspetor)
- [ ] Ícone ativo tem glow laranja
- [ ] Em iPhone X+: safe-area respeitada (não fica sob a barra do home indicator)
- [ ] Labels não cortam
- [ ] Trocar de tab atualiza conteúdo

---

## 🏠 Dashboard V2

- [ ] Saudação personalizada por horário (manhã/tarde/noite)
- [ ] Streak chip aparece se streak >= 1
- [ ] **Próximo treino** é o card maior da tela
- [ ] Recovery chip dentro do próximo treino (não card separado)
- [ ] Heatmap aparece com 8 semanas
- [ ] Heatmap rola horizontalmente em telas pequenas
- [ ] Plano ativo em acordeão `<details>` colapsável
- [ ] Clicar em um dia do plano vai pro Workout daquele dia
- [ ] Card progressão mostra "+X%" ou "Construindo base"
- [ ] Atalho calendário "Últimos 7 dias" funciona
- [ ] Conquistas mostram badges desbloqueados

---

## 🏋️ Workout

- [ ] Cronômetro inicia no clique de "Iniciar"
- [ ] Trocar A/B/C/D atualiza lista imediatamente
- [ ] Registrar série atualiza:
  - [ ] Round progress por exercício (ring)
  - [ ] Linha vira modo compacto "S1 80kg × 8 ✓"
  - [ ] % global no header
  - [ ] Barra de progresso no header
- [ ] Cor da barra muda conforme % (vermelho/laranja/verde)
- [ ] Sugestão de carga aparece (chip azul "💡")
- [ ] Timer de descanso aparece ao registrar série
- [ ] "Pular" / "+30s" do descanso funcionam
- [ ] Finalizar treino salva e redireciona pra histórico
- [ ] **Cooldown:** treinar de novo < 12h → banner amarelo + sessão salva com xp=0
- [ ] Deixar treino aberto 2h → toast de aviso
- [ ] Deixar treino aberto 3h → auto-pausa

---

## 📅 Calendário

- [ ] Grade mensal aparece
- [ ] Nav prev/today/next funciona
- [ ] Clicar em dia abre painel
- [ ] Adicionar comentário, salvar → ✎ aparece na célula
- [ ] Recarregar app → comentário persiste
- [ ] Apagar comentário → ✎ some
- [ ] Cores corretas: vermelho (0%), laranja (1-99%), verde (100%)
- [ ] Hoje destacado com borda laranja
- [ ] Aderência calculada e exibida no header

---

## 📚 Biblioteca

- [ ] Em mobile: grid 1 coluna, cards legíveis
- [ ] Em tablet: grid 2 colunas
- [ ] Em desktop: grid 3 colunas
- [ ] Busca por texto funciona
- [ ] Clicar no botão "Filtros" abre painel
- [ ] Selecionar 2+ grupos musculares filtra (intersecção entre busca + grupo)
- [ ] Selecionar nível (Iniciante/Intermediário/Avançado) filtra
- [ ] Badge mostra quantidade total de filtros ativos
- [ ] "Limpar filtros" funciona
- [ ] Cards mostram estrutura muscular detalhada (Peitoral superior, etc.)
- [ ] Clicar em card abre modal de detalhes
- [ ] Modal mostra mídia (se houver), execução, músculos, erros, dicas, observações
- [ ] Cards bloqueados (PRO/PRO+) ficam esmaecidos com cadeado
- [ ] CTA "Ver planos" funciona em card bloqueado

---

## 🎯 Onboarding (somente em conta nova)

- [ ] Cria nova conta → entra direto no onboarding
- [ ] 8 etapas no total
- [ ] Etapa 1: nome + sexo (3 opções incluindo "Prefiro não dizer")
- [ ] Etapa 2: objetivo (6 opções)
- [ ] Etapa 3: nível + tempo de treino
- [ ] Etapa 4: dias + tempo + horário
- [ ] Etapa 5: equipamentos
- [ ] Etapa 6: peso + altura + idade
- [ ] Etapa 7: esportes (multi-select) + preferências livres
- [ ] Etapa 8: lesões + card explicativo da IA
- [ ] Voltar funciona
- [ ] Avançar valida campos obrigatórios
- [ ] Última etapa gera plano e vai pro dashboard

---

## 👤 Conta V2

- [ ] Foto/iniciais aparecem no topo
- [ ] Clicar "Adicionar foto" abre seletor de arquivo
- [ ] Selecionar imagem < 2MB → foto aparece em data URL
- [ ] Selecionar imagem > 2MB → toast de erro
- [ ] Plano atual mostrado em card destacado
- [ ] Editar objetivo/nível/dias/tempo inline + Salvar atualiza
- [ ] Idioma muda labels da nav
- [ ] Tipo de conta athlete ↔ personal alterna
- [ ] Exportar JSON funciona
- [ ] Sair da conta funciona
- [ ] Apagar conta pede confirmação

---

## 💎 Planos

- [ ] Grid responsivo (1/2/3 colunas)
- [ ] FREE aparece como card adicional
- [ ] Plano atual destacado com badge "atual"
- [ ] PRO em highlight (gradient)
- [ ] FAQ collapsable embaixo
- [ ] Clicar Assinar → simulação ou Stripe real

---

## 📈 Progresso

- [ ] Tabs Volume/Força/Tendências como segmented control
- [ ] Volume: gráfico 8 semanas
- [ ] Força: gráfico 1RM + indicador de confiança
  - [ ] < 3 pontos: amarelo "Estimativa baseada em poucos dados"
  - [ ] 3-9: azul "Confiança média"
  - [ ] ≥10: verde "Alta confiança"
- [ ] Tendências: mensal + anual
- [ ] Peso corporal visível em todas as abas
- [ ] Histórico corporal scrollable

---

## 🛡️ Admin (apenas para emails listados em config)

- [ ] Acessar `#/admin` → painel aparece
- [ ] 7 abas: Visão geral · Usuários · Funil · Financeiro · Carteira · Live View · IA & uso
- [ ] **Funil**: 5 barras (Cadastro → Retenção 30d) com % funcionais
- [ ] **Carteira**: 3 stat cards (Entradas/Saídas/Líquido) + tabela por tier
- [ ] **Live View**: treinos ativos, ações últimos 5min, lista de últimas ações

---

## 🌐 Multi-idioma

- [ ] Conta → Idioma → trocar PT/EN/ES
- [ ] Labels da nav mudam imediatamente
- [ ] Persiste em reload

---

## 🔒 Auth

- [ ] Login com email/senha funciona
- [ ] Signup cria conta
- [ ] Logout limpa sessão
- [ ] Refresh mantém sessão

---

## 🚨 Edge cases

- [ ] Sem internet → app abre cached (PWA)
- [ ] Conta sem plano ativo → CTA claro pra gerar
- [ ] Conta sem treinos → empty states adequados em todas as telas
- [ ] Trocar idioma com texto não traduzido → fallback pt-BR
- [ ] Imagem de exercício 404 → fallback funciona

---

## ✅ Checklist de release

- [ ] Smoke test passou
- [ ] Bugs verificados
- [ ] Regressão (compatibilidade) verificada
- [ ] Testado em iPhone real (Safari)
- [ ] Testado em Android real (Chrome)
- [ ] Testado em desktop (Chrome ou Firefox)
- [ ] Lighthouse: Performance ≥ 85, Accessibility ≥ 90, Best Practices ≥ 90, PWA ≥ 80
- [ ] Console sem erros em fluxo principal
- [ ] CHANGELOG.md atualizado
- [ ] Tag git criada: `v1.2.0-launch-ready`

---

**Versão deste checklist:** 1.2.0 — junho/2026
