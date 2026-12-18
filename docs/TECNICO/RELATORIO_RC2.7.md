# FORJA — Relatório técnico RC2.7

**Versão de trabalho:** 1.2.2-RC2.7  
**Data:** 2026-10-15  
**Base:** RC2.6  
**Status:** Publicada em `https://fitforja.netlify.app` em 2026-10-15 (deploy `6ad0a12b28978e7f138f232c`); cadastro, sessão, perfil e quota validados em produção. Entrega de boas-vindas aguarda DNS e rotação segura da chave Resend.

## Entregas desta rodada

- Cadastro não tenta inserir `profiles` antes da sessão autenticada. A migration `002_pro_schema.sql` já instala `handle_new_user`, que cria perfil e quota como trigger `security definer`; `loadUserData` só precisa completar o perfil quando há sessão válida.
- Cadastro valida email/senha no repositório e torna a resposta de email já cadastrado acionável.
- `signOut` verifica o erro devolvido pelo Supabase. Botões no shell e no perfil mostram progresso, notificam falha e o drawer fecha ao sair.
- Paginação da Biblioteca e do Histórico força atualização imediata da rota; filtros da Biblioteca atualizam também estado, rótulos e visibilidade do paginador.
- Saudação da Home usa saudação gramaticalmente correta por hora local.
- Corrigidos contrastes de superfícies da Home no tema claro.
- Idioma abre opções sob demanda. Alternância de tema e atalho da Galeria de Conquistas foram movidos para o cartão de identidade do perfil.
- Trocar idioma dentro do drawer atualiza o painel sem substituir a tela que está aberta ao fundo nem fechar as opções de idioma.
- Sino no topo é atalho para configurações de lembretes; não representa push ativo nem pede permissão.
- Galeria de conquistas aparece acima do drawer e permanece interativa quando aberta pelo cartão de perfil.
- Benefícios dos planos foram reorganizados; descrições evitam prometer IA real.

## Cadastro e emails

No Dashboard do projeto Supabase, **Authentication → Providers → Email → Confirm email** foi desativado e a alteração salva. Um cadastro controlado em produção criou sessão imediatamente; após recarregar, a sessão persistiu e o app carregou o perfil FREE e sua quota. A conta temporária de QA permanece no primeiro passo do onboarding; não foi gerado plano para evitar uma chamada de IA potencialmente paga.

A integração de boas-vindas com Resend está implementada e a Edge Function autenticada `send-welcome-email` está publicada. A migration 005 foi aplicada; a tabela tem RLS e nenhum grant para `anon`/`authenticated`. A chamada real de teste foi autenticada, mas a Resend respondeu HTTP 403; nenhum email foi entregue. O workspace Resend atualmente acessível não tinha domínios. `fitforja.app` foi cadastrado no Resend para preparação, mas o usuário confirmou que o domínio ainda não foi registrado; consultas públicas retornam NXDOMAIN. Será necessário registrar o domínio e configurar os registros DNS antes de verificar remetente e testar novamente. `WELCOME_FROM_EMAIL` e `WELCOME_APP_URL` permanecem configurados.

Durante a investigação, chaves Resend foram exibidas pela interface de criação/boas-vindas e revogadas imediatamente; nenhuma chave é registrada neste relatório. A chave configurada anteriormente como `RESEND_API_KEY` está revogada e precisa ser substituída manualmente, diretamente nos painéis, por uma nova chave de permissão **Sending access**. Não compartilhar a chave em chat. Depois da verificação do domínio e da atualização do secret, repetir o envio controlado.

## IA real: entradas necessárias

- Provedor/modelo escolhido (OpenAI é o padrão da arquitetura atual).
- Chave do provedor armazenada como secret no Supabase.
- Teto mensal de gasto e quotas/rate limits por plano, definidos antes de habilitar chamadas.
- A Edge Function `generate-workout` já existe no código; confirmar publicação e adicionar quota/rate limit server-side. Atualmente a quota é consumida no cliente, e a função pode ser invocada diretamente.
- Validar saída estruturada e erros do provedor. A função atual retorna um plano genérico quando o JSON gerado não pode ser analisado.
- Teste em staging aprovado com fixture/mock antes de qualquer chamada paga.

A configuração continua em `local_simulator`; esta rodada não consumiu créditos de IA.

## Validação

- `node --check` nos JavaScripts alterados: aprovado.
- Parsing de `package.json` e `capacitor.config.json`: aprovado.
- Smoke local interativo: cadastro/onboarding local, saudação da Home, Biblioteca 1/8→2/8, Histórico 1/2→2/2, sino, idioma, tema claro, galeria e logout pelo drawer; conta e sessões de teste removidas ao final.
- Signup Supabase isolado com cliente simulado sem sessão: confirmou zero acesso à tabela `profiles`; não houve chamada ao projeto real.
- RC2.7 publicada no Netlify; HTML, folha RC2.7, configuração, tela de autenticação e Service Worker retornam HTTP 200. A tela pública de login abriu corretamente.
- O primeiro pacote manual tinha entradas ZIP com separadores incompatíveis e os assets retornavam 404; foi substituído antes da conclusão por um ZIP com caminhos padrão, validado com 54 arquivos e diretórios `config`, `public` e `src`. O deploy corrigido foi publicado e os recursos essenciais foram novamente verificados em produção.
- Teste real de signup validou sessão imediata, persistência após reload, perfil e quota FREE. A conta temporária permanece no onboarding inicial; plano não gerado para evitar custo de IA.
- Envio de boas-vindas testado em produção e falhou com HTTP 403 da Resend. A conta foi criada e permaneceu acessível; o fluxo não bloqueou autenticação.
- QA de layout em aparelhos reais permanece pendente.
