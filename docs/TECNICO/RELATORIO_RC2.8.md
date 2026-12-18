# FORJA — Relatório técnico RC2.8

**Versão de trabalho:** 1.2.2-RC2.8  
**Data:** 2026-10-15  
**Status:** publicada em produção no Netlify; migration e função administrativa aplicadas no Supabase.  
**Deploy:** `https://fitforja.netlify.app` (2026-10-15).

## Entregas incluídas na RC2.8

- Corrigido o fluxo de cadastro em modo local: o envio Supabase de boas-vindas passa a depender do modo efetivo do repositório.
- Mantida a seleção de múltiplos objetivos no onboarding, com objetivo principal compatível com o gerador atual.
- Corrigida a colisão de numeração entre duas migrations 005. A alteração de objetivos está em `supabase/migrations/006_profile_goals.sql`; a migration de emails de boas-vindas permanece como 005.
- O limite de quatro treinos FREE é refletido na apresentação do plano: dias excedentes ficam em prévia desfocada com acesso a Planos.
- A tela de treino impede abrir os exercícios de dias adicionais FREE; o limite server-side/local continua sendo a autoridade para registrar sessões.
- A tentativa de salvar sessão e consumir quota precede o crédito de XP e a limpeza das séries; teste local com quota esgotada confirmou que XP, séries e histórico permanecem intactos.
- O resumo semanal do Plano ativo calcula o percentual pelas séries registradas em relação às séries previstas por dia, sem tratar uma sessão parcial como treino completo.
- Removidas conquistas duplicadas com critérios idênticos; uma sessão que atinge mais de um marco exibe um resumo único, evitando uma sequência longa de popups.
- Revisada a rota do painel: produção usa a Edge Function `admin-dashboard` com validação de JWT/allowlist e paginação. O cliente foi corrigido para não sugerir que a lista global já está disponível sem o endpoint publicado.
- A etapa de retenção do funil mede retorno por treino concluído; o painel agora informa que origem de tráfego e atribuição de campanha não estão conectadas.
- Onboarding redesenhado com cabeçalho e progresso compactos, seletores minimalistas com estado acessível e sem cartão externo em cada etapa; o fluxo e os campos persistidos não mudaram.
- A allowlist `ADMIN_EMAILS` foi configurada e `admin-dashboard` publicada; a importação do SDK foi fixada após o bundler falhar com a dependência flutuante.

## Validação executada

- `node --check` passou nos seis arquivos JavaScript alterados nesta rodada.
- O editor não apontou erros nos arquivos JavaScript modificados.
- Smoke test local com cadastro novo concluiu onboarding com objetivos Hipertrofia e Força e gerou plano de cinco dias.
- Confirmado no app que FREE inclui quatro dias, o quinto aparece desfocado com CTA e a rota direta do dia quinto abre a prévia bloqueada.
- Com quatro sessões semanais configuradas no fixture local, finalizar uma sessão apresentou o limite e preservou XP, séries e número de sessões.
- O teste sem token confirmou rejeição HTTP 401; não foi feita consulta privilegiada nem validação com sessão admin autenticada.
- A migration 006 aparece aplicada na lista remota do Supabase.
- Smoke test de render confirmou cards, estado selecionado e avanço de etapa; viewport móvel e desktop não tiveram overflow horizontal.
- Na revisão pós-publicação foi encontrada uma chamada `get_quota_status` sem sessão durante o boot. O repositório agora bloqueia a chamada para visitantes e preserva a consulta para usuários autenticados; teste com sessão simulada passou. Esta correção é apenas local e não está no deploy público atual.
- A função `admin-dashboard` consta ativa; chamada sem autenticação foi rejeitada com HTTP 401.
- Netlify confirmou a publicação; a URL canônica serve o meta build `1.2.2-RC2.8`, e HTML, config, onboarding, CSS, patch RC2.8 e Service Worker responderam HTTP 200.
- Nenhum plano real por IA, email externo, checkout ou escrita no Supabase foi executado durante estes testes.

## Validações restantes após publicação

1. Validar listas admin, funil e Live View com sessão admin autenticada.
2. Email de boas-vindas permanece dependente de `fitforja.app` registrado/verificado no Resend e de uma nova chave `Sending access` configurada diretamente nos secrets do Supabase. Não compartilhar chaves no chat.
3. Executar QA de cadastro, checkout e quota na versão pública e QA visual em aparelhos reais iOS/Android; notificações push e alertas com app fechado ainda não estão ativos.
4. Fazer novo deploy apenas após encerrar a revisão pendente e agrupar as correções locais, conforme orientação do usuário.

## Próxima etapa

Publicação pública concluída no projeto Netlify original após selecionar a conta/time corretos; o domínio público foi verificado servindo RC2.8.
