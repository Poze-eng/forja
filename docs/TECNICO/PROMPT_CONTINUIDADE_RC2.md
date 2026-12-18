# FORJA — PROMPT DE CONTINUIDADE (histórico RC2)
# Copie o bloco abaixo para uma nova conversa.

> Este documento registra as pendências do ciclo RC2 e não representa o estado atual. Para o estado RC2.5 e QA recente, consulte [`RELATORIO_RC2.5.md`](RELATORIO_RC2.5.md).

---

```
# PROJETO FORJA — CONTINUIDADE PÓS-RC2

## A. Contexto
A FORJA é um PWA/mobile-first de treino (vanilla JS + Supabase + Stripe).
- ZIP original da rodada anterior: `FORJA_v1.2.2_RC1.1.zip` (intocado).
- Versão resultante: **v1.2.2-RC2** (`FORJA_v1.2.2_RC2.zip`).
- Arquitetura: SPA com hash router, store reativo próprio, repositório
  local (localStorage) + repositório Supabase, Edge Functions, migrations 001-004.
- Stack: sem framework/build — HTML + JS puro + CSS em camadas
  (styles.css → v1.2.0 → v1.2.1 → v1.2.2 → v1.2.2-rc2). Chart.js via CDN.

Antes de qualquer alteração, LEIA `docs/TECNICO/RELATORIO_RC2.md`
(diagnóstico completo, checklist e pendências) e `docs/TECNICO/PROGRESS_REDESIGN_RC2.md`.

## B. Estado atual
**Funcionando:** auth Supabase, treino/séries/histórico, progresso, RLS,
webhook Stripe, checkout real (Edge Function) — tudo verificado em código.

**Corrigido na RC2 (não validado em produção ainda):**
1. Guarda anti-simulação: host público força `mode=supabase` (main.js).
2. Retorno do checkout Stripe agora dá feedback (sem ativar plano no frontend).
3. Email admin corrigido (fitfirja → fitforja).
4. Conta removida da nav; perfil abre em drawer lateral via botão ⋯.
5. Feedback de salvamento de objetivo/rotina + ação "Reorganizar rotina?".
6. Rótulos "DIA N" no seletor de treino.
7. Progresso: resumo executivo (treinos/semana, volume 30d, 1RM) + estado vazio.

**Mantido sem alteração:** engines de treino/progresso/gamificação, schema
001-003, todas as Edge Functions, painel admin, painel personal, i18n.

## C. Decisões técnicas
- Repositório local NÃO foi removido — serve para dev/testes; só é
  selecionável em localhost ou com ?mode=local.
- A tela /settings não foi reescrita: o drawer a renderiza (reuso total).
- Fonte de verdade do plano: webhook Stripe → profiles.tier (nunca o frontend).
- Migration 004 (photo_url, photo_pos, active_plan_key) preparada, NÃO aplicada.

## D. Pendências (detalhes no RELATORIO_RC2.md, seção 6)
P-01 configurar secrets Stripe no Supabase · P-02 aplicar migration 004 ·
P-03 definir APP_BASE_URL do domínio final · P-04 migrar admin p/ role no
banco · P-05 identificar o botão "próxima sessão" relatado (não existe com
esse nome; provavelmente é o "Começar treino" do Dashboard).

## E. Acessos necessários
Supabase (Secrets das Edge Functions + SQL editor), Stripe (dashboard,
modo teste), Netlify (deploy). Nunca compartilhe chaves em texto — defina
como variáveis de ambiente nos respectivos painéis.

## F. Próximas etapas (prioridade)
1. Aplicar migration 004 em staging e validar (critério: colunas existem,
   app antigo não quebra).
2. Configurar secrets Stripe + webhook em modo TESTE e fazer compra com
   cartão 4242...; critério: plano muda para pro após webhook, não antes.
3. Deploy da RC2 no Netlify (staging) e QA mobile do drawer de perfil.
4. Responder P-05 e ajustar o CTA correspondente se necessário.
5. (Futuro) foto de perfil via Supabase Storage em vez de data URL.

## G. Checklist de continuidade
- [ ] Migration 004 aplicada e validada
- [ ] Checkout testado com Stripe test-mode (sucesso + falha)
- [ ] Webhook validado (tier muda só após evento)
- [ ] Drawer de perfil testado em iOS Safari + Android Chrome
- [ ] P-05 respondida
- [x] Deploy de produção da RC2.4 autorizado, executado e verificado em 2026-10-14; RC2.5 publicada e verificada em 2026-10-15.

## H. Proteção contra regressões
NÃO altere sem justificativa concreta: workout-engine, progress-engine,
gamification, migrations 001-003, Edge Functions, a guarda de modo do
main.js e o contrato {success, url} do checkout. Após qualquer mudança,
rodar `node --check` em todos os .js e revalidar o fluxo de checkout.
Reversão: restaurar o ZIP RC1.1 (original) ou reverter os arquivos RC2.
```

---
