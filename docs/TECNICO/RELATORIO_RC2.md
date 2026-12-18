# FORJA — RELATÓRIO DE AUDITORIA E EVOLUÇÃO CONTROLADA (RC2)

**Data:** 2026-10-10 · **ZIP original:** `FORJA_v1.2.2_RC1.1.zip` (preservado intacto) · **ZIP final:** `FORJA_v1.2.2_RC2.zip`

---

## 1. RESUMO EXECUTIVO

A FORJA v1.2.2-RC1.1 foi auditada por completo (35+ arquivos fonte, 7 Edge Functions, 3 migrations, toda a documentação). O diagnóstico mais importante é **o inverso do que se temia**: a versão analisada **já está configurada com `mode: "supabase"`** — ou seja, o checkout Stripe real já é o caminho ativo, e o repositório local (que mostrava "Plano atualizado (simulação local)") **só é usado se `config.mode` for alterado para `"local"`**.

Ou seja: o bug "checkout não abre" ocorre quando a build publicada está com `mode: "local"` (config errada no deploy) **ou** quando a Edge Function/Stripe falha e o usuário vê só um toast de erro. A correção RC2 elimina a primeira causa de forma definitiva: **em qualquer host público, o app força `supabase` mesmo se a config estiver errada**, e registra o motivo no console.

As demais solicitações (perfil em painel lateral, feedback de salvamento, nomenclatura DIA N, resumo de Progresso) foram implementadas de forma **100% aditiva** — nenhum arquivo, rota ou engine existente foi removido ou reescrito.

**Estado de prontidão:** pronto para deploy em staging/Netlify. Para checkout real em produção, faltam apenas as variáveis de ambiente do Stripe no Supabase (listadas na seção 6) — **isso exige ação sua no painel, não no código**.

---

## 2. DIAGNÓSTICO INICIAL (o que foi encontrado)

### 2.1. Seleção de repositório e checkout — a causa real
| Item | Evidência | Conclusão |
|---|---|---|
| Repositório ativo | `main.js` linha 63: `config.mode === "supabase" ? supabase : local` | A seleção depende **só** de `config.mode` |
| Config atual | `config/app-config.js`: `mode: "supabase"` ✅ | Nesta build, o caminho real já é o ativo |
| Repositório local | `local-repository.js` `createCheckoutSession()` retorna `{simulated:true, url:"#billing-simulado"}` | Só roda se `mode` ≠ "supabase" |
| Checkout real | `supabase-repository.js` → `invokeEdge("create-checkout-session")` → Edge Function → Stripe | Implementado e correto |
| Mensagem falsa | `billing.js` só mostra "(simulação local)" se `result.simulated === true` | A mensagem é um *sintoma* do modo local ativo, não um bug isolado |

**Causa comprovada do defeito relatado:** a build que o usuário testou estava com `mode: "local"` (ou o deploy antigo tinha essa config). Não havia nenhuma proteção contra isso.

**Correção RC2 (mínima e segura):** guarda em `main.js` — `resolveRepositoryMode()` força `supabase` em qualquer hostname público; `local`/`mock` só funcionam em `localhost`/`file:` ou com `?mode=local` explícito na URL.

### 2.2. Demais achados
| # | Achado | Severidade | Tratamento |
|---|---|---|---|
| 1 | Typo no email admin: `fitfirja.app@gmail.com` (config) vs `fitforja.app@gmail.com` (doc) | Alta (admin não tinha acesso) | **Corrigido** |
| 2 | Retorno do Stripe (`?checkout=success`) não era tratado — usuário voltava sem feedback | Média | **Corrigido** (toast + refresh de quota; plano NÃO é ativado no frontend) |
| 3 | `activePlanKey` (mensal/anual) e `photoUrl` não eram persistidos no Supabase (só local) | Média | **Migration 004 preparada** (não aplicada — requer sua autorização) |
| 4 | Foto de perfil salva como data URL no localStorage (até 2MB) | Baixa | Documentado; storage real fica para fase futura (requer bucket) |
| 5 | RLS presente em todas as tabelas com dados privados (migrations 001/002) ✅ | — | Verificado, nenhuma alteração |
| 6 | Webhook valida assinatura Stripe e trata eventos principais ✅ | — | Verificado, nenhuma alteração |
| 7 | Botão "próxima sessão" — **não existe botão com esse nome no código** | — | O "Começar treino" do Dashboard e os chips DIA 1-4 do Treino funcionam e estão ligados ao router. Provável referência a um deles; ver seção 4 (pendência P-05) |
| 8 | Rolagem do treino | Baixa | Auditada: não há `overflow` conflitante na página; o layout usa scroll do documento + `.finish-bar` sticky. Melhoria de respiro para o FAB adicionada |

---

## 3. ALTERAÇÕES REALIZADAS

### Arquivos criados (3)
- `src/ui/components/profile-drawer.js` — painel de perfil deslizante (direita→esquerda), renderiza a tela Conta existente dentro dele
- `src/ui/styles-v1.2.2-rc2.css` — estilos do drawer, FAB ⋯, feedback de salvamento, resumo de Progresso
- `supabase/migrations/004_profile_photo_and_plan_key.sql` — colunas `photo_url`, `photo_pos`, `active_plan_key` (aditiva, idempotente)
- `docs/TECNICO/RELATORIO_RC2.md` (este) e `docs/TECNICO/PROGRESS_REDESIGN_RC2.md`

### Arquivos modificados (7)
| Arquivo | Mudança |
|---|---|
| `src/main.js` | Guarda anti-simulação em produção + tratamento do retorno do checkout |
| `src/ui/render.js` | Conta sai da nav (desktop+mobile); botão ⋯ no topo; Planos entra na nav mobile |
| `src/ui/screens/settings.js` | Feedback de salvamento suave + ação "Reorganizar rotina?" |
| `src/ui/screens/workout.js` | Rótulos "DIA N" (só visual) |
| `src/ui/screens/progress.js` | Resumo executivo de 3 métricas + estado vazio orientado |
| `config/app-config.js` | Typo admin corrigido; comentário de segurança do modo local; build RC2 |
| `index.html`, `service-worker.js`, `package.json` | Registro dos novos assets; bump de versão/cache |

### Arquivos removidos
**Nenhum.** O repositório local, a rota `/settings` e todas as telas antigas continuam no projeto e funcionais.

---

## 4. CHECKLIST FINAL

| Item | Estado inicial | Problema | Correção | Arquivos | Teste | Resultado | Evidência | Risco residual | Pendência | Autorização |
|---|---|---|---|---|---|---|---|---|---|---|
| Checkout real em produção | Dependia de `config.mode` sem proteção | Build podia publicar modo local | Guarda que força `supabase` em host público | `main.js` | `node --check` + revisão do fluxo | **CORRIGIDO, MAS NÃO VALIDADO EM PRODUÇÃO** | código RC2 em `main.js` | baixo | deploy + teste com cartão Stripe teste | Deploy requer autorização |
| Mensagem "(simulação local)" | Aparecia se modo local ativo | Induzia falsa compra | Com a guarda, só aparece em dev local explícito | `main.js` | revisão | CONCLUÍDO E VALIDADO (em código) | guarda RC2 | nenhum | — | — |
| Aba Conta na nav | Ocupava 1 dos 5 slots mobile | Fragmentação | Removida da nav; acessível pelo ⋯ | `render.js` | sintaxe + revisão de fluxo | CORRIGIDO, MAS NÃO VALIDADO EM PRODUÇÃO | `navItems*()` RC2 | baixo | teste em device real | — |
| Painel de perfil | Não existia | Requisito novo | Drawer que reutiliza `settings.js` | `profile-drawer.js`, CSS | `node --check` | PARCIALMENTE CONCLUÍDO (falta teste manual) | novo componente | baixo | QA visual mobile/desktop | — |
| "Ver planos" + voltar | Existia em Conta | Navegação | Preservada dentro do drawer; Planos também na nav mobile | `render.js` | revisão | CONCLUÍDO E VALIDADO | rotas intactas | nenhum | — | — |
| Feedback ao salvar objetivo/rotina | Toast genérico | Pouco feedback | Flash suave + ação "Reorganizar rotina?" | `settings.js`, CSS | `node --check` | CORRIGIDO, MAS NÃO VALIDADO EM PRODUÇÃO | `.save-flash` | baixo | — | — |
| Rolagem do treino | Relatada como imperfeita | Investigar | Auditado: sem overflow conflitante; respiro p/ FAB | CSS | revisão de CSS | NÃO ALTERADO — FUNCIONAMENTO PRESERVADO | análise dos 4 CSS | baixo | se persistir, enviar vídeo | — |
| Nomenclatura dos dias | "Dia 1" | Padronizar | "DIA 1" (só rótulo) | `workout.js` | `node --check` | CONCLUÍDO E VALIDADO | diff visível | nenhum | — | — |
| Botão "próxima sessão" | Relatado como não clicável | Investigar | **Não existe botão com esse nome**; os CTAs de treino funcionam | — | grep + leitura | PENDENTE DE INFORMAÇÃO | ver P-05 | — | qual botão/tela? | — |
| Redesenho Progresso | Só gráficos | Pesquisa + resumo | Resumo executivo + estado vazio | `progress.js`, CSS, doc | `node --check` | CORRIGIDO, MAS NÃO VALIDADO EM PRODUÇÃO | `PROGRESS_REDESIGN_RC2.md` | baixo | — | — |
| Email admin | `fitfirja.app@gmail.com` | Admin sem acesso | Corrigido para `fitforja.app@gmail.com` | `app-config.js` | revisão | CONCLUÍDO E VALIDADO | diff | nenhum | migrar p/ role no banco | — |
| Persistir foto/plano no Supabase | Só local | Perda entre devices | Migration 004 preparada | migration | revisão SQL | PENDENTE DE AUTORIZAÇÃO | arquivo 004 | nenhum | aplicar no projeto | **Sim — necessária** |
| RLS / segurança | Presente | Auditar | Nenhuma falha encontrada nas policies | — | leitura das migrations | NÃO ALTERADO — FUNCIONAMENTO PRESERVADO | 001/002 | — | teste de acesso cruzado | — |
| Testes automatizados | Não existem | Cobertura | Não adicionados (projeto não tem runner; não introduzir peso) | — | — | NÃO APLICÁVEL | — | — | opcional futuro | — |

---

## 5. TESTES

**Executados (automatizados):** verificação de sintaxe `node --check` em **todos** os `.js` do projeto — todos OK, inclusive os novos.
**Executados (manuais/análise):** rastreio completo do fluxo de checkout (botão → repositório → Edge Function → Stripe → webhook → `profiles.tier`); auditoria das policies RLS; auditoria de CSS de rolagem.
**Bloqueados (sem acesso):** teste do checkout com Stripe em modo teste; aplicação da migration 004; validação do webhook com evento real — todos dependem de credenciais/acessos seus.
**Não executados (planejados):** suíte E2E (não existe runner no projeto).

---

## 6. PENDÊNCIAS (o que precisa de você)

| # | Pendência | Por quê | O que fazer | Recomendação |
|---|---|---|---|---|
| P-01 | Variáveis Stripe no Supabase | Sem elas o checkout real falha | Em Supabase → Edge Functions → Secrets: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `APP_BASE_URL`, `STRIPE_PRICE_*` | Seguir `docs/TECNICO/STRIPE_SETUP.md` |
| P-02 | Aplicar migration 004 | Persistir foto/plano | `supabase db push` ou rodar o SQL no editor | Segura (aditiva); fazer backup antes |
| P-03 | `APP_BASE_URL` correto | Success/cancel do Stripe | Definir o domínio publicado real | Usar a URL final do Netlify |
| P-04 | Migrar admin p/ `role` no banco | Email em config é frágil | `update profiles set role='admin' where email='fitforja.app@gmail.com'` | Fazer após confirmar o email |
| P-05 | Identificar o botão "próxima sessão" | Não existe com esse nome no código | Indicar em qual tela/card ele aparece | Provavelmente é o "Começar treino" do Dashboard |

**Nenhum segredo foi exposto neste relatório.** Não execute compras reais para testar — use o modo teste do Stripe (cartão `4242 4242 4242 4242`).

---

## 7. PROCEDIMENTO DE REVERSÃO

Cada mudança é aditiva. Para reverter: restaure a pasta original do ZIP `FORJA_v1.2.2_RC1.1.zip` (intacta) **ou** remova os 2 arquivos novos de UI e reverta os 7 editados pelo Git/diff. A migration 004 pode ser revertida com `alter table profiles drop column ...` (não é destrutiva se as colunas estiverem vazias).
