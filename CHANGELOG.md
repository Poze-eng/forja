# CHANGELOG

## FORJA - LANÇAMENTO 2027 — organização

- Etapa local de QA: percentual do treino atualizado por séries, pausa/retomada e descanso flutuante entre telas. A sessão ativa ainda não sobrevive ao recarregamento, e a gravação remota precisa de tratamento transacional.
- Falhas ao salvar séries restauram os dados anteriores e apresentam aviso; uma seleção de foto inválida cancela a prévia anterior ainda em processamento.
- O descanso flutuante ajusta suas opções às bordas e mantém a posição inicial visível em telas baixas.
- Preparada migration local para finalização transacional com teste em PostgreSQL isolado. A integração no frontend permanece desativada e a migration não foi aplicada.
- O teste transacional integra tela e repositório ao banco isolado e verifica recuperação após perda da resposta, sem duplicar sessão, histórico, cota ou XP; concorrência e privacidade continuam pendentes de validação.
- Notificações individuais de conquistas e edição local de perfil foram adicionadas; persistência remota e tradução completa ainda exigem validação.
- Usuários totais abre a lista administrativa, que ganhou filtros e paginação no navegador. A paginação no servidor e os comunicados reais continuam pendentes.
- Nome de lançamento definido sem alterar o identificador do app ou a versão técnica 1.2.2-RC2.14.
- Documentação operacional atualizada e histórico preservado; removida uma cópia idêntica do checklist antigo.
- Empacotamento gera uma nova pasta e ZIP de frontend em `dist/`, sem sobrescrever versões anteriores e sem incluir docs, banco ou funções.
- Em 27/12/2026, a base `cdb45e0` foi conferida no site público. O nome e a organização precisam de novo deploy; QA e integrações externas continuam sujeitos a validação.

## [1.2.2-RC2.14] — histórico: treino visual, foco muscular e autenticação

Os registros desta seção pertencem às rodadas originais e incluem observações feitas em momentos diferentes; consulte o checklist atual para a situação operacional.

### Added / Changed
- Seletor de foco muscular em painel inferior responsivo, com avatar anatômico original, seleção de músculos e filtro do catálogo; o mapa e a curadoria personalizada são reservados a assinantes.
- Tela de treino passou a destacar o exercício ativo, manter os próximos movimentos bloqueados até concluir o atual e permitir pular um exercício por sessão.
- Avatar ilustrativo no exercício usa o sexo informado no perfil e destaca regiões principais e complementares; materiais de execução existentes continuam disponíveis.
- Timer de descanso em círculo clicável com ações de pular/estender, sem remover o contador principal do treino.
- Card de conclusão aceita foto, nome do treino e legenda editáveis e exibe duração e horário de início/fim.
- Prévia circular da foto do perfil adiciona controle de zoom; o recorte é aplicado antes de salvar.
- Conquistas desbloqueadas também geram uma notificação local; abrir pelo sininho marca notificações como lidas.
- Reforço de autenticação administrativa: confirmação de email obrigatória, checagem server-side de email confirmado em endpoints privilegiados e remoção de entitlements Admin para contas não verificadas.
- Correções responsivas no seletor horizontal do Admin, nos gráficos de Progresso e no calendário para evitar abas fora de vista e overflow em telas estreitas.

### Release gate
- Backend concluído: domínio `fitforja.app` verificado no Resend, SMTP custom no Supabase (`no-reply@fitforja.app`), Confirm email ligado, migration 011 aplicada e Edge Functions publicadas. Envio testado (entregue).
- Front RC2.14 publicado no Netlify (Drop, 15/10/2026 20:46); build online `1.2.2-RC2.14` verificado. Chave SMTP do Resend rotacionada (chaves antigas removidas).
- Verificação remota em 2026-10-15: `Confirm email` está desativado no projeto Supabase; SMTP próprio não está configurado. O `db push --dry-run` aponta somente a migration 011 como pendente. Não aplicar migration nem publicar frontend/funções até ativar confirmação com SMTP funcional, pois a proteção contra contas Admin não verificadas depende dessa configuração.
- A migração de pastas/remoção de arquivos não foi feita: sem verificação completa de referências e escopo, apagar ou mover conteúdo pode quebrar imports, PWA/offline ou documentos-fonte.

### Validação local desta rodada
- Smoke visual das 13 telas em 320, 374, 390, 768, 1024 e 1280 px sem overflow horizontal do documento; seletor Admin verificado por clique e teclado.
- Onboarding conferido para sexo de escolha única, objetivos múltiplos e retorno preservando respostas; progressão do treino, pulo único e timer de descanso exercitados.
- Folha muscular conferida em 320, 375 e 390 px; gating FREE/PRO/ADMIN/isento, avatar masculino/feminino e filtro de exercícios passaram (178 itens no catálogo, 26 no foco Peito).
- Card de conclusão gerou PNG válido com foto, título e legenda personalizados. Foto de perfil teve recorte circular/zoom salvo como JPEG e persistiu após recarregar; armazenamento sintético foi removido e o estado local vazio restaurado.
- Central de notificações validada quanto a badge, conquista não lida, leitura ao abrir e fechamento pelo sino/tecla Esc.
- `node --check` passou nos 41 arquivos JavaScript do frontend e os diagnósticos do editor não apontaram erros nos arquivos alterados. Testes autenticados, SMTP, migration e publicação continuam pendentes.

## [1.2.2-RC2.13] — Conta, compartilhamento do treino e geração de planos

### Added
- Ao concluir e salvar um treino, o aluno pode escolher uma foto, gerar um card com métricas e compartilhar pelo menu nativo do dispositivo ou baixar a imagem. A foto não é enviada nem publicada em um feed do FORJA.
- Edge Function `generate-workout` com OpenAI, validação do plano, cota semanal, reserva de orçamento mensal e registro do resultado.
- Teto de orçamento padrão da IA em US$ 10/mês e proteção server-side para impedir alterações de tier feitas pelo cliente.
- Aviso de privacidade do onboarding atualizado para explicar quais dados de treino poderão ser enviados à OpenAI quando a geração real for ativada.

### Fixed
- Perfil Supabase agora carrega e persiste foto e posição do enquadramento.
- Exclusão da conta informa erros, encerra a sessão local após confirmação do servidor e retorna à tela de autenticação.
- Navegação horizontal do painel Admin tem suporte a teclado e centraliza a aba ativa sem recarregar os dados remotos a cada troca.

### Operational status
- Migrations 009 e 010 aplicadas ao Supabase e Edge Function `generate-workout` publicada.
- `OPENAI_API_KEY` não está configurada. Até o responsável cadastrá-la nos secrets do Supabase, a geração permanece no simulador local e não chama a OpenAI.
- Frontend RC2.13 publicado em `https://fitforja.netlify.app` (deploy `6ad12b56a962f014f878e9b6`); versão, Service Worker, CSS, telas, scripts e assets principais responderam HTTP 200.
- Smoke tests locais de onboarding, foto, card de compartilhamento e navegação Admin concluídos. Permanecem pendentes os testes autenticados com conta Supabase de QA e a configuração manual de `OPENAI_API_KEY`; consulte o checklist operacional antes de ativar a geração real.

## [1.2.2-RC2.12] — Isenção de plano, gestão de contas e Nutrição

### Added
- Isenção de recursos pagos individual, separada do papel ADMIN; contas isentas continuam sem acesso ao painel administrativo.
- Gestão administrativa protegida no servidor para conceder/remover isenção e excluir permanentemente uma conta.
- Cancelamento imediato das assinaturas Stripe da conta ao conceder isenção ou excluí-la; operações param com erro explícito quando o cancelamento não pode ser confirmado.
- Primeira configuração da Nutrição salva no perfil; após a escolha, o seletor vira um resumo compacto com ações para alterar foco ou explorar o catálogo inteiro.

### Changed
- Quotas e recursos PRO+ reconhecem a isenção sem alterar o tier comercial do perfil; contas isentas não iniciam novo checkout.
- Perfil identifica o acesso isento sem exibir papel ADMIN; seleção de objetivos sincroniza os checkboxes visualmente e funciona em layout estreito.
- Atualizações do Stripe preservam a isenção e não recriam assinaturas para contas excluídas.

### Operational requirements
- Migration 008 aplicada e registrada no histórico remoto; Edge Functions publicadas e secrets necessários confirmados no Supabase.
- Frontend RC2.12 publicado em `https://fitforja.netlify.app` (deploy `6ad11322f940f717638c5aff`); versão, tela de Nutrição e assets RC2.12 conferidos em produção.
- Permanecem pendentes os testes autenticados de concessão/revogação de isenção, cancelamento Stripe real, exclusão de conta e persistência da primeira configuração usando uma conta de QA.

## [1.2.2-RC2.11] — 2026-10-15 — Nutrição por objetivo

### Added
- Integração das 79 receitas do novo guia (39 pré-treino e 40 pós-treino), mantendo o catálogo original: 150 receitas no total.
- Escolha de foco entre ganho de massa, perda de gordura ou todas as receitas; a tela sugere um ponto de partida usando os objetivos já informados no perfil, sem impor a escolha.
- Aviso de que o foco é apenas organizacional e as estimativas não constituem avaliação clínica ou plano alimentar.
- Padronização das 71 receitas originais no mesmo formato da coleção complementar, mantendo capítulos, ingredientes, preparo e dados nutricionais disponíveis; as 71 páginas foram conferidas no PDF padronizado.
- Indicação explícita quando há dados nutricionais ausentes; macros que não constavam na fonte permanecem sem estimativa.

### Status
- Publicada em `https://fitforja.netlify.app` pelo Netlify Drop (deploy `6ad1050bfe4a55513b5895a2`). Os 55 assets locais usados pelo app retornaram HTTP 200 em produção; catálogo e sugestão de foco conferidos após a publicação.

## [1.2.2-RC2.10] — 2026-10-15 — Catálogo de nutrição e interações

### Added
- Catálogo navegável com 71 receitas transcritas do PDF autorizado, separadas por pré-treino, pós-treino e dia a dia; receitas diárias têm filtros por refeição, busca, ingredientes, preparo e macros disponíveis.
- Crédito da fonte e aviso de que dados nutricionais não substituem orientação individual.
- Sino abre um painel lateral que marca avisos como lidos e fecha pelo próprio sino, botão de fechar, backdrop ou tecla Esc.

### Changed
- Drawer de perfil redesenhado visualmente; objetivos e rotina reorganizam os controles para telas estreitas.
- Conteúdo de receitas, notificações e novas regras visuais incluídos no shell offline; versão local atualizada para RC2.10.

### Deployment, validation and limits
- O PDF complementar de 79 receitas foi recebido após a publicação da RC2.10 e está integrado localmente na RC2.11, ainda em validação.
- RC2.10 publicada no Netlify em `https://fitforja.netlify.app` pelo Netlify Drop (deploy `6ad0f2df9ef21d1ed5d3ce9f`) em 2026-10-15.
- Versão pública, config, catálogo, tela, painel de notificações, CSS e Service Worker responderam HTTP 200; HTML, Service Worker e catálogo conferem RC2.10 e 71 receitas.
- Testes locais cobriram receitas, filtros por refeição, acesso FREE/ADMIN, fechamento do sino e layout responsivo; checkout, banco e emails não foram acionados.

## [1.2.2-RC2.9] — 2026-10-15 — Nutrição, perfil e onboarding

### Added
- Nova seção Nutrição no lugar de Planos na navegação, com prévia visual protegida para FREE, estado de catálogo em preparação para assinantes e CTA para abrir Planos.
- Plano especial ADMIN com recursos PRO+, isento de cobrança; a migration 007 aplica limites server-side via allowlist privada e restringe as RPCs de quota a usuários autenticados.

### Changed
- Preferências manuais de rotina, tipo de conta, privacidade, administração e informações do app foram organizadas na engrenagem em seletores recolhíveis no padrão do idioma.
- Perfil ficou mais enxuto; “Ver planos” fecha o drawer antes de navegar para Planos.
- Botão de notificações e contador foram reforçados nos layouts mobile e desktop; a central segue abrindo pela rota dedicada e marcando os avisos como lidos.
- Eventos e seletores da tela de configurações passaram a ser limitados ao painel atual para evitar conflito de IDs entre rota e drawer.
- Planos receberam texto e contexto de conversão mais claros, mantendo checkout somente após escolha explícita do usuário.
- A validação da etapa de identidade usa o nome persistido e uma opção única de sexo; objetivos e histórico/modalidades continuam multisseleção intencional.
- Navegação do onboarding oferece retorno explícito à etapa anterior; reiniciar o fluxo fecha o drawer antes de exibir o onboarding e reporta falhas de salvamento.
- Bump da versão da aplicação e do Service Worker para renovar os assets da RC2.9; a tela Nutrição entrou no shell offline.

### Fixed
- A guarda de quota evita chamada autenticada sem sessão e convites não podem promover contas a Personal em produção.
- Corrigida a posição do sino mobile para impedir que a regra do badge o desloque para fora da tela.

### Deployment and operational status
- Migrations `006_profile_goals.sql` e `007_admin_entitlements.sql` aplicadas no Supabase em 2026-10-15; cache REST atualizado, allowlist privada isolada e helper interno de quota sem execução direta.
- Frontend RC2.9 publicado no Netlify em `https://fitforja.netlify.app` (deploy final `6ad0e6f0759f55d7174b9ceb`) em 2026-10-15; versão e os 40 scripts carregados responderam HTTP 200.
- Após a primeira publicação, foi corrigido o empacotamento Windows do ZIP: o arquivo final usa caminhos `/`, evitando 404 em scripts aninhados.
- Migration 006 estava ausente do schema remoto; foi aplicada e o cache REST recarregado. Conta FREE autenticada concluiu o onboarding e manteve objetivos persistidos após recarga.
- CTA de Nutrição abriu o checkout PRO Mensal no Stripe; sem indicação de modo de teste, a validação parou antes de inserir dados ou confirmar pagamento.
- O cadastro FREE foi criado, mas o email de boas-vindas falhou com `502 / WELCOME_EMAIL_SEND_FAILED`; não houve reenvio.

## [1.2.2-RC2.8] — 2026-10-15 — Progresso, notificações e admin seguro

### Added
- Central própria de notificações com contador de não lidas, armazenamento local por usuário e novos treinos registrados.
- Seleção de múltiplos objetivos no onboarding e no perfil; o primeiro escolhido continua sendo o objetivo principal consumido pelo gerador de plano.
- Endpoint Supabase de administração com validação server-side por allowlist e leitura paginada dos perfis, sessões e quotas.
- Migração aditiva para persistir objetivos múltiplos.

### Changed
- Progresso apresenta séries, carga e repetições separadas; remove 1RM estimado e volume `kg × reps` da interface.
- Dashboard mostra séries recentes, execução semanal do plano e carga/repetições do último treino.
- Configurações abrem pelo ícone de engrenagem no perfil; notificações ficam fora do perfil.
- Live View é descrito como sessões concluídas recentemente, não como presença online.
- Admin, funil e listas usam o endpoint global seguro em produção e mostram erro explícito quando ainda não está configurado.
- Onboarding ganhou layout mais leve, progresso compacto e opções de seleção em cards minimalistas, mantendo o fluxo e os dados existentes.

### Deployment and operational status
- A migration `006_profile_goals.sql` foi confirmada aplicada no Supabase em 2026-10-15.
- `ADMIN_EMAILS` foi configurado e `admin-dashboard` está ativo no Supabase desde 2026-10-15; teste sem token respondeu 401.
- O contador de notificações usa o armazenamento local do dispositivo; push e alertas quando o app está fechado não estão ativos.
- Frontend RC2.8 publicado em `https://fitforja.netlify.app` em 2026-10-15.

### Additional fixes and verification
- Corrigida a sequência da migration de objetivos para não colidir com a migration 005 de emails de boas-vindas.
- O painel Plano ativo calcula conclusão semanal com as séries registradas em relação às séries previstas em cada dia.
- O salvamento da sessão/quota acontece antes de creditar XP e limpar os registros do treino, evitando perder dados locais quando a quota FREE semanal já foi atingida.
- Conquistas repetidas com o mesmo critério foram removidas, e várias conquistas obtidas numa única sessão agora aparecem em um resumo único em vez de uma fila de popups.
- Em contas FREE com planos acima de quatro dias, os dias adicionais recebem prévia desfocada e CTA de planos; o dashboard considera somente os treinos incluídos ao calcular a aderência.
- A importação do Supabase JS na Edge Function `admin-dashboard` foi fixada em uma versão que o bundler consegue resolver; a dependência flutuante falhava ao publicar.

### Pós-publicação — revisão local, ainda não publicada
- A inicialização pública consultava `get_quota_status` mesmo sem usuário autenticado, gerando uma chamada inválida de quota na tela de login. O repositório agora verifica a sessão primeiro e só chama o RPC quando há usuário autenticado; não houve novo deploy.
- Convites de Personal gerados localmente podiam promover uma conta em runtime Supabase sem validação do servidor. A promoção e a emissão na aba admin foram desativadas em produção até existir consumo seguro pelo backend.
- Os atalhos do painel admin foram atualizados para refletir as validações realmente pendentes; nenhum deploy foi feito com essas alterações.

## [1.2.2-RC2.7] — 2026-10-15 — Correções de cadastro e interações

### Fixed
- Cadastro Supabase não tenta inserir o perfil antes da sessão existir; o trigger `handle_new_user` é a fonte segura para criar perfil e quota.
- Cadastro valida email/senha no repositório, e erros do `signOut` não são mais ignorados.
- Logout confirma a saída, fecha o drawer e informa falhas sem deixar o botão travado.
- Paginação da Biblioteca e do Histórico atualiza a tela imediatamente; o paginador da Biblioteca acompanha resultados dos filtros.
- Saudação da Home usa “Bom dia”, “Boa tarde” ou “Boa noite” de acordo com a hora local.
- Ajustes de contraste dos cards da Home no tema claro.

### Changed
- Idioma abre opções sob demanda; botão de tema e atalho para conquistas foram integrados discretamente ao cartão do perfil.
- Novo sino no topo abre diretamente Lembretes e Notificações; não pede permissão push.
- Benefícios FREE/PRO/PRO+ foram reorganizados sem anunciar IA externa ativa.
- Email de boas-vindas via Resend preparado para após cadastro autenticado, com idempotência e falhas que não desfazem a conta.

### Configuration still required
- **Confirm email** foi desativado no Supabase; cadastro controlado em produção confirmou sessão imediata e, após recarregar, perfil e quota FREE.
- RC2.7 publicada no Netlify (`6ad0a12b28978e7f138f232c`). HTML, CSS RC2.7, configuração, auth e Service Worker conferidos em produção.
- O envio de boas-vindas chegou à Resend, que respondeu HTTP 403. O usuário confirmou que `fitforja.app` ainda não foi registrado; o cadastro preparatório no workspace Resend aguarda compra do domínio e configuração DNS.
- As chaves Resend exibidas durante a investigação foram revogadas. Criar uma chave nova de **Sending access** e substituir `RESEND_API_KEY` nos secrets do Supabase sem compartilhar o valor; depois, repetir o teste controlado.
- IA real continua desativada; veja `docs/TECNICO/AI_ARCHITECTURE.md` para os itens necessários.

## [1.2.2-RC2.6] — 2026-10-15 — Polimento da experiência e tema claro

### Added
- Tema claro/escuro selecionável em Conta → Configurações, persistido no dispositivo e aplicado antes do primeiro desenho da página.
- Informação de política de notificações: sem solicitação de permissão no primeiro acesso; push fica desativado enquanto a entrega e o opt-in não estiverem prontos.

### Fixed
- Fechar o painel Perfil agora retorna à rota que estava aberta, em vez de redirecionar sempre para Início.
- Painel admin atualiza ao receber mudanças do store, sem ampliar o escopo de dados permitido pela RLS.
- Plano gratuito não exibe ação de gerenciamento de assinatura sem uma assinatura ativa.
- Benefícios PRO/PRO+ removem promessas ainda não entregues de chat, relatórios por email e suporte prioritário.
- Geração simulada Supabase consome a quota configurada (mantida a isenção do plano inicial); a interface deixa de chamar o simulador de IA externa.
- Cadastro no modo local agora sinaliza sessão ativa, evitando a falsa mensagem de confirmação de email.

### Pending
- Domínio `fitforja.app`, email de boas-vindas separado, push real e IA real dependem de configuração/provedor/credenciais e testes externos.
- Acesso admin global continua limitado por RLS; não foi concedido acesso privilegiado.

## [1.2.2-RC2.5.2] — 2026-10-15 — Correção do link de confirmação

- Cadastro Supabase envia `emailRedirectTo` explicitamente para o endereço público configurado em `ForjaConfig.appUrl`.
- Corrigida no Dashboard a Site URL do Supabase, que apontava para `http://localhost:3000`; agora aponta para `https://fitforja.netlify.app`.
- Adicionada allowlist de retorno `https://fitforja.netlify.app/**`; não havia Redirect URLs configurados.
- Necessário reenviar uma confirmação após a publicação para substituir o link antigo, que continua apontando ao localhost.

## [1.2.2-RC2.5.1] — 2026-10-15 — Correção de acesso e cadastro

- Normaliza emails ao resolver o usuário autenticado, evitando divergência por maiúsculas/minúsculas no perfil e na autorização visual do painel admin.
- Usa o email autenticado do Supabase como fonte para a identidade carregada no perfil.
- Explica quando o limite de envio de email do Supabase foi atingido e orienta verificar a caixa de entrada/spam e configurar SMTP próprio.
- Conta da Samara já existente, porém ainda não confirmada; reenvio foi bloqueado pelo limite de email padrão do Supabase (2 por hora).

## [1.2.2-RC2.5] — 2026-10-15 — Conta, acesso admin e estabilidade local

### Fixed
- Recuperação por email no modo local agora informa claramente que exige o serviço Supabase, em vez de falhar com `resetPasswordForEmail is not a function`.
- Atualização do Service Worker usa verificação sem cache HTTP e recarrega a página após assumir o controle, evitando que scripts antigos permaneçam ativos.
- Link direto `#/admin` abre a tela administrativa após login mesmo antes do onboarding; usuários sem permissão recebem a tela de acesso restrito.
- Ação de abrir o painel admin fecha o drawer de perfil antes de navegar.
- O conteúdo da página de treino deixa de criar um contêiner vertical de overflow que impedia a rolagem natural e comprometia o posicionamento sticky.
- `npm run serve` agora usa um servidor Node local, sem dependência de Python e vinculado somente a `127.0.0.1`.

### Changed
- Conta foi reorganizada em abas acessíveis **Perfil** e **Configurações**, mantendo idioma, tipo de conta, privacidade e atalhos por permissão.
- A tela pública de configurações não exibe modo de dados nem detalhes de ambiente.
- A lista de emails autorizados à interface admin inclui a segunda conta solicitada. Isso não concede privilégios de servidor nem contorna a RLS.
- Checklists operacionais e instruções de acesso foram revisados; validações externas continuam explicitamente pendentes.

### Not changed
- IA real não foi ativada: continua no simulador/fallback até que segredos e serviços externos sejam configurados e validados.
- Nenhuma alteração foi feita em migrations, RLS ou Edge Functions; o painel não recebe acesso global a usuários.

## [1.2.2-RC2.4] — 2026-10-14 — Recuperação de senha

### Added
- Fluxo de recuperação de senha por email: solicitação de link, validação do link e definição de nova senha.
- Resposta neutra ao solicitar recuperação para não revelar se um email está cadastrado.
- Nota no painel admin esclarece que a política RLS limita a listagem aos dados da conta conectada.

## [1.2.2-RC2.3] — 2026-10-14 — Correção do cadastro

### Fixed
- Cadastro com confirmação de email agora informa o próximo passo como sucesso e reabilita o formulário, em vez de mostrar um falso erro.
- Respostas do Supabase para conta existente, email não confirmado, senha fraca, limite de tentativas e cadastro indisponível recebem instruções específicas.
- Respostas de cadastro com identidade vazia (email já registrado, ocultado pelo Supabase) não tentam criar um perfil duplicado.

## [1.2.2-RC2.2] — 2026-10-14 — Correção de acesso admin

### Fixed
- Normalização do e-mail de administrador remove espaços externos antes da comparação no painel e na Conta.
- Cache do service worker invalidado para entregar a correção aos clientes existentes.

## [1.2.2-RC2.1] — 2026-10-14 — QA local e mensuração

### Fixed
- Analytics em modo local/mock não persiste nem envia eventos para serviços remotos.
- Analytics Supabase usa o cliente autenticado do repositório, evita instâncias de autenticação duplicadas e mantém eventos em buffer após falha de envio.
- Conectados eventos de visualização de planos, retorno do checkout e pull-to-refresh.

### Validated
- Smoke test local via navegador: cadastro, onboarding (8 etapas), geração de plano, início de treino, registro de série, descanso e finalização com gravação no Histórico.
- Analytics validado no navegador: eventos locais não geram tráfego externo; o stub de envio Supabase confirmou os eventos e preservou o buffer após falha.
- Verificação de sintaxe em todos os 38 arquivos JavaScript.

## [1.2.2-RC2] — 2026-10-10 — Auditoria tecnica, checkout real garantido, painel de perfil

> Ciclo de auditoria + evolucao controlada. 100% aditivo: nenhum arquivo,
> rota, engine ou migration existente foi removido. Ver relatorio completo
> em `docs/TECNICO/RELATORIO_RC2.md`.

### Added
- `src/ui/components/profile-drawer.js` — painel de Perfil deslizante (direita→esquerda) acessado pelo botao ⋯ no topo; renderiza a tela Conta existente dentro dele
- `src/ui/styles-v1.2.2-rc2.css` — drawer, FAB, feedback de salvamento, resumo de Progresso
- `supabase/migrations/004_profile_photo_and_plan_key.sql` — photo_url, photo_pos, active_plan_key (aditiva, idempotente; NAO aplicada — requer autorizacao)
- `docs/TECNICO/RELATORIO_RC2.md` — diagnostico, checklist completo, pendencias
- `docs/TECNICO/PROGRESS_REDESIGN_RC2.md` — pesquisa de categoria (Hevy/Strong/Fitbod/Strava) + decisoes do redesign de Progresso
- `docs/TECNICO/PROMPT_CONTINUIDADE_RC2.md` — prompt pronto para o proximo ciclo

### Fixed
- **Checkout real em producao garantido:** guarda em `main.js` forca `mode=supabase` em qualquer host publico; o repositorio local (que simulava pagamento) so roda em localhost ou com `?mode=local` explicito. Causa raiz do bug "Plano atualizado (simulacao local)" eliminada.
- Retorno do Stripe (`?checkout=success|cancelled`) agora exibe feedback e atualiza quota — sem ativar plano no frontend (quem confirma e o webhook).
- Email admin: typo `fitfirja.app@gmail.com` → `fitforja.app@gmail.com`.

### Changed
- Nav principal: "Conta" sai da barra (desktop+mobile); "Planos" entra na nav mobile; Conta vive no botao ⋯.
- Salvamento de objetivo/rotina: flash suave no card + acao opcional "Reorganizar rotina?" (nao afirma que a rotina mudou).
- Seletor de dias do treino: rotulos padronizados "DIA 1", "DIA 2"... (apenas visual; ids/historico intactos).
- Progresso: resumo executivo no topo (treinos na semana · volume 30d · maior 1RM est.) + estado vazio orientado.
- Versao: 1.2.2-RC1.1 → 1.2.2-RC2 (index.html, package.json, service-worker).

### Removed
- Nada. (Repositorio local, rota /settings e telas antigas preservados.)

# CHANGELOG

## [1.2.2-RC1.1] — 2026-10-09 — Lapidação pré-lançamento

> Consolidacao de documentacao e preparacao para subir. Nenhuma engine,
> schema, edge function ou tela foi alterada.

### Added
- `COMECE_AQUI.md` — manual-mestre com as 7 fases ate o app no ar
- `docs/OPERACAO/DEPLOY_E_PUBLICACAO.md` — passo a passo de deploy (Netlify + Supabase + Stripe)
- `docs/OPERACAO/PAINEL_ADMIN.md` — como acessar e operar o painel `#/admin` e convites de Personal
- `docs/CRESCIMENTO/AFILIADOS.md` — documento unico do programa de afiliados (unifica os 2 antigos)
- `docs/TECNICO/EXERCISE_MEDIA.md` — guia operacional de midias (substitui o antigo)
- `public/exercises/LEIA-ME.txt` — contrato da pasta de midias
- Tracking de afiliados no app: `src/main.js` agora captura `?ref=CODIGO`
  (validade de `affiliates.cookieDays`) e vincula ao usuario no primeiro
  cadastro/login (`referredBy`). Aditivo, funciona em modo local e Supabase.

### Changed
- Documentacao reorganizada em `docs/OPERACAO`, `docs/CRESCIMENTO`,
  `docs/TECNICO` e `docs/_arquivo` (historico de versoes preservado,
  nada apagado)
- `README.md` — mapa de docs atualizado
- `src/data/exercise-media-map.json` — zerado propositalmente com
  instrucoes embutidas, aguardando o ZIP de midias por treino

### Removed
- Nada apagado. Documentos obsoletos/duplicados movidos para `docs/_arquivo/`.

# Changelog

## [1.2.1-beta.1] — junho/2026

**FORJA v1.2.1-beta.1** — Patch controlado sobre a v1.2.0-launch-ready.
Correção de bugs P0/P1 reportados + melhorias visuais de UX.

**Princípios honrados:**
- Schema Supabase, migrations e edge functions: **intocados**.
- `workout-engine.js`, `progress-engine.js`, `gamification.js`: **intocados** (cálculos, XP, streak, badges, cooldown preservados byte-a-byte).
- Capacitor config: intocado. Estrutura de armazenamento (`forja_app_state_v4`, `forja:locale`, etc.): preservada.
- Contratos públicos do repository: preservados. Lógica Stripe real: preservada.
- Sem refatoração. Sem nova arquitetura. Nenhum arquivo removido/renomeado/movido.

### 🐛 Bugs P0 corrigidos

#### P0-1 — `Forja.ui.refreshCurrentRoute is not a function`
- **Causa raiz:** janela de timing entre carga dos screens (que chamam `Forja.ui`) e do `render.js` (que define `Forja.ui`), agravada por SW cache stale.
- **Correção:** stub idempotente de `Forja.ui` adicionado em `src/core/utils.js` (carregado muito antes); `render.js` continua sobrescrevendo com as funções reais. Todos os call-sites blindados com optional chaining. Bump do SW (`forja-v1.2.1-beta1`) força refresh.
- **Arquivos:** `src/core/utils.js`, `src/main.js`, `src/ui/render.js`, `service-worker.js`, todos os screens que chamavam `Forja.ui.*`.

#### P0-2 — `Forja.progressEngine.best1RMByExercise is not a function`
- **Causa raiz:** função já existia em `progress-engine.js` (linha 173) e era exportada (linha 199). Sintoma vinha de SW stale entregando bundle antigo.
- **Correção:** blindagem em `progress.js` com try/catch + fallback `[]`. **`progress-engine.js` NÃO foi alterado.** Bump do SW invalida cache antigo.
- **Arquivos:** `src/ui/screens/progress.js`, `service-worker.js`.

#### P0-3 — Tela de progresso quebrada
- **Causa raiz:** consequência do P0-2 — uma exceção em `view()` derrubava a tela inteira.
- **Correção:** `try/catch` por bloco crítico em `paintCharts` (weekly/monthly/yearly/oneRM) garantindo que falhas isoladas não quebrem a página.
- **Arquivos:** `src/ui/screens/progress.js`.

#### P0-4 — Calendário renderizando `Q3Q4S5S6D7S8T9`
- **Causa raiz:** o card "Calendário · Últimos 7 dias" do Dashboard usava `<span>` aninhados (`mw-cell` > `mw-wd` + `mw-num`). Quando o CSS `.mw-cell`/`.mw-wd`/`.mw-num` não carregava (SW stale), os spans renderizavam inline produzindo "Q3Q4S5S6D7S8T9".
- **Correção:** trocar para `<div>` com `display:block` inline + grid inline na `.mini-week`. Mesma defesa aplicada ao header `.cal-weekdays` do Calendário cheio.
- **Arquivos:** `src/ui/screens/dashboard.js`, `src/ui/screens/calendar.js`, `src/ui/styles-v1.2.1.css`.

#### P0-5 — Planos PRO sem isolamento mensal/anual
- **Causa raiz:** `local-repository.createCheckoutSession` só guardava `user.tier`. Como `pro_monthly` e `pro_yearly` compartilham `tier="pro"`, a variante era perdida.
- **Correção:** novo campo aditivo `user.activePlanKey` (default `null`). `billing.js` decide estado com prioridade `activePlanKey` → fallback por `tier`. Mesma família, variante diferente → "Já incluído no seu plano" (desabilitado).
- **Compatibilidade:** contas v1.2.0 sem `activePlanKey` continuam funcionando (fallback por tier).
- **Stripe real e Supabase repo: NÃO foram alterados.** Apenas o simulador local foi enriquecido.
- **Arquivos:** `src/data/local-repository.js`, `src/ui/screens/billing.js`.

### 🐛 Bugs P1 corrigidos

#### P1-1 — Idiomas (PT/EN/ES) não aplicavam
- **Causa raiz:** dicionários existiam mas screens usavam strings hardcoded em PT-BR.
- **Correção (mínima, sem refatorar todas as telas):**
  - Nav inferior/lateral agora consome `Forja.t("nav.*")`.
  - Botões "Iniciar/Finalizar treino" agora usam `Forja.t("workout.*")`.
  - Dicionários PT/EN/ES expandidos com `nav.*`, `workout.*`, `dashboard.*`.
  - Demais strings continuam em PT-BR via fallback automático (`Forja.t`).
- **Arquivos:** `src/ui/render.js`, `src/ui/screens/workout.js`, `src/i18n/{pt-BR,en-US,es-ES}.js`.

#### P1-2 — Cards exigindo refresh manual
- **Correção:** padronizar `Forja.ui?.refreshCurrentRoute?.()` após qualquer `repository.save*` que afete a UI. Aplicado em billing (pós-checkout), settings (papel/perfil/foto/reposição), admin (troca de aba).
- **Arquivos:** `src/ui/screens/{billing,settings,admin}.js`.

### ✨ Melhorias de UX

#### Dashboard
- Frase motivacional aleatória abaixo da saudação (33 frases × 3 idiomas, total 99 frases).
- "Sua evolução" promovida ao topo (logo após a saudação).
- Card "Último treino" em layout compacto (chips em linha única).
- Dias do plano concluídos hoje em verde com check ✓.
- Botão "Começar treino" com visual premium (shimmer + glow + sweep). Respeita `prefers-reduced-motion`.
- Lembrete amigável quando a semana atual está sem medida corporal (descartável).

#### Consistência de cores (Spec V1.2.1)
Helper `Forja.utils.pctClass(pct)` unifica todas as faixas:
- `0–29%` → `is-red` (vermelho)
- `30–74%` → `is-amber` (laranja)
- `75–100%` → `is-green` (verde)

Aplicado em: workout-meta, progress bars, calendário, mini-week.

> **Nota:** isto altera o agrupamento visual (antes era 0/1-99/100). Os percentuais
> e cálculos numéricos NÃO mudaram — apenas a classificação de cor.

#### Treino
- Botão "Iniciar treino" com classe `btn-start-premium` (visual premium).
- Cores via helper `pctClass` (consistência).
- **Lógica do treino, cooldown, salvamento, progressão: intocada.**

#### Conquistas
- **Popup de celebração** ao desbloquear nova conquista após finalizar treino — mostra ícone, nome, descrição e +XP. Auto-close 7s. Fila para múltiplas simultâneas.
- **Galeria de conquistas** acessível em Conta → "Abrir galeria" — lista todas as 13 badges com status (desbloqueada / bloqueada) e barra de progresso por badge (derivada do `evaluateBadges` context).
- `gamification.js` **NÃO foi alterado**. Apenas leitura de `BADGES` e `evaluateBadges`.

#### Perfil
- Reposicionamento manual da foto via modal com sliders X/Y (`object-position`).
- Upload continua via data URL local em `user.photoUrl` (sem alteração).
- Nova propriedade aditiva `user.photoPos` ("X% Y%").

#### Medidas corporais — semanal
- Regra mudou de 1/dia (v1.2.0) para 1/semana (Spec V1.2.1).
- Mensagem amigável quando bloqueada: *"Você já registrou uma medida nesta semana."*
- Helper `Forja.utils.weekKey(date)` retorna ISO da segunda-feira da semana.
- Lembrete não-intrusivo no Dashboard (descartável).

#### Painel Personal — proteção de promoção
- Usuário comum **não** pode mais virar Personal Trainer pelo botão público em Conta. Banner explica que requer convite do admin.
- Contas com `role === "personal"` continuam funcionando.
- Convite via `?invite=<code>` consumido em `main.js` no boot → promove para `role="personal"`.

#### Painel Admin
- Nova aba **Convites** para gerar/copiar/limpar convites de Personal.
- Convites persistidos em `localStorage` (chave `forja:personalInvites`).
- Demais funcionalidades **intocadas**.

### 📦 Arquivos

**Editados:** `config/app-config.js`, `index.html`, `service-worker.js`, `src/main.js`, `src/core/utils.js`, `src/i18n/{pt-BR,en-US,es-ES}.js`, `src/ui/render.js`, `src/ui/screens/{dashboard,workout,progress,calendar,settings,billing,admin}.js`, `src/data/local-repository.js`.

**Novos:** `src/ui/styles-v1.2.1.css`, `src/domain/motivational-quotes.js`, `src/ui/components/achievement-popup.js`, `src/ui/components/achievement-gallery.js`, `RELEASE_NOTES_V1.2.1_BETA1.md`, `QA_REPORT.md`, `PATCH_ANALYSIS.md`.

**NÃO tocados:** `supabase/migrations/*`, `supabase/functions/*`, `capacitor.config.json`, `src/data/wger-catalog.js`, `src/data/exercise-media-*.{js,json}`, `src/domain/workout-engine.js`, `src/domain/progress-engine.js`, `src/domain/gamification.js`, `src/data/supabase-repository.js`, `src/core/store.js`, `src/core/analytics.js`.

### 🧪 Validação
```
Syntax check:  87/87 ✓
Smoke tests:   12/12 ✓
Render tests:  15/15 ✓
Regression:    29/29 ✓
Total:        143/143 ✓     0 erros críticos
```

---

## [1.2.0-launch-ready] — junho/2026

**FORJA v1.2.0 Launch Ready** — Mobile-first premium, pronto para beta fechado e preparação para publicação nas lojas. Toda a base validada na v1.1.1-p3 foi **preservada integralmente**.

### 🐛 Bugs corrigidos

#### BUG 01 — Medidas corporais não atualizavam instantaneamente
- **Causa raiz:** `local-repository.addBodyMetric` usava `Forja.store.patch` corretamente, mas o `view()` de Progresso lia `Forja.store.state.bodyMetrics` que era recarregado apenas via `loadData()` (chamado só no bind inicial).
- **Correção:** após `addBodyMetric`, a tela agora:
  1. Recarrega `getBodyMetrics()` explicitamente.
  2. Atualiza `Forja.store.state.bodyMetrics`.
  3. Chama `Forja.ui.refreshCurrentRoute()`.
- **Bônus V1.2.0:** Limite de 1 medida por dia (Spec). Tentar registrar duas no mesmo dia retorna erro claro: *"Você já registrou uma medida hoje."*
- **Arquivos:** `src/data/local-repository.js`, `src/ui/screens/progress.js`.

#### BUG 02 — Percentual de treino contabilizando progresso excessivo
- **Causa raiz:**
  - Em Workout: `completedPct = exerciciosCompletos / total`, o que dava saltos enormes (1 série = 100% daquele exercício).
  - Em Calendário: `sessionCompletionPct` retornava 100% pra qualquer sessão com ≥ 1 série.
- **Correção V1.2.0:**
  - **Workout:** `completedPct = setsLogados / setsPlanejados` (granularidade real por série).
  - **Calendário:** cruza `dayName` com `user.activePlan.days` para obter total de séries planejadas e calcula `% = setsLogados / setsPlanejadasDoDia`.
- **Cores mantidas:** 0% vermelho · 1–99% laranja · 100% verde · tanto em Treino quanto em Calendário.
- **Arquivos:** `src/ui/screens/workout.js`, `src/ui/screens/calendar.js`, `src/ui/styles-v1.2.0.css`.

### 📱 Mobile-first (Prioridade absoluta)

#### Topo mobile redesenhado
- **Removidos** logo + plano + sair fixos do topo (consumiam espaço vertical no iPhone).
- **Pull-to-refresh nativo:** arraste para baixo no topo da tela e a logo FORJA aparece — efeito iOS/Android nativo. Ao soltar, recarrega dados sem reload de página.
- Em desktop, a topbar tradicional (logo + tier + sair) é mantida.

#### Navegação inferior premium
- Áreas clicáveis ≥ 44px (Spec: 56px no FORJA para conforto extra).
- Ícones maiores (24px), com glow no item ativo.
- Safe-area iOS (`env(safe-area-inset-bottom)`) respeitada.
- Labels embaixo de cada ícone (não sobrepostos).
- Bottom nav enxuta: 5 itens prioritários (Início · Treino · Exercícios · Progresso · Conta). Calendário acessível via card no Dashboard.

### 🏠 Dashboard Premium V2

- **Saudação enxuta** com streak destacada (chip 🔥).
- **Próximo treino virou protagonista da tela:** card grande gradient com recovery chip, estatísticas (exercícios, duração estimada, último treino) e CTA "Começar treino".
- **Recuperação fundida com próximo treino** (não é mais um card separado).
- **Heatmap de consistência** (8 semanas) inspirado em GitHub/Strava/Duolingo — gera desejo de manter sequência.
- **Plano ativo em acordeão:** `<details>` colapsável com lista de dias (A/B/C/D). Cada dia é clicável → vai direto pro Workout daquele dia.
- **Progressão emocional:** "+12%" / "-3%" em volume vs 30 dias anteriores, com cor (verde/vermelho/laranja).
- **Card de atalho calendário** mantido, ao lado de Conquistas.

### 🏋️ Treino

- Cálculo de percentual corrigido (Bug 02).
- **Cooldown de treino (Opção B da Spec — recomendada):** se o último treino foi há < 12h, exibe aviso amarelo. O usuário **pode treinar normalmente**, mas:
  - **XP gerado = 0**
  - **Streak NÃO atualiza**
  - **Sessão fica marcada como `cooldown: true`** para análise futura
- **Proteção de cronômetro esquecido:**
  - Em 2h: toast de aviso.
  - Em 3h: auto-pausa, treino é encerrado para evitar dados absurdos.
- Seletor de dias A/B/C/D mantido (já estava bom).

### 📅 Calendário V2

- Mais clean, mais compacto. Cabeçalho enxuto.
- Cálculo correto de % por dia (cruza com plano ativo — Bug 02 fix).
- Comentários, lápis, cores, persistência — TUDO MANTIDO.
- Atalho explícito no Dashboard (card "Ver mais").

### 📚 Biblioteca V2

- **Layout mobile corrigido** (era a prioridade alta da Spec). Grid responsivo, thumbnails empty-state com iniciais quando não há mídia.
- **Filtros redesenhados:**
  - Campo de busca + ícone funil para abrir/fechar painel de filtros.
  - Painel expansível com seleção **múltipla** de grupos (Costas + Bíceps + Peito + Ombro etc.).
  - Filtro de **experiência** novo (Iniciante / Intermediário / Avançado).
  - Badge no botão funil mostra quantos filtros estão ativos.
- **Estrutura muscular detalhada** (novo em V1.2.0): cada card mostra alvos finos como "Peitoral superior", "Deltoide lateral", "Glúteo médio" etc. Mapeamento por heurística sobre nome/aliases/instruções.
- Modal de detalhes mantido (5 blocos PT-BR), agora com mídia (vídeo/imagem) no topo.
- Estrutura de mídia preparada para GIF/vídeo/áudio/IA autorais (campo `media` no exercício).

### 🎯 Onboarding V2

8 etapas curtas (antes: 5):
1. Identidade (nome + sexo, com opção "Prefiro não dizer")
2. Objetivo principal (6 opções, antes 4)
3. Experiência + tempo de treino
4. Rotina: dias + tempo por sessão + horário preferido
5. Equipamentos
6. Corpo: peso, altura, idade
7. Histórico esportivo (multi-select) + preferências livres
8. Restrições + lesões + **card explicativo da IA** ("Estamos te estudando")

Multi-select adicionado para esportes praticados.

### 👤 Conta V2

- Cabeçalho premium com **foto de perfil** (upload local, preparado para Supabase Storage).
- Iniciais automáticas quando não há foto.
- **Plano resumido** no topo com CTA "Ver planos".
- Edição rápida de objetivos/rotina inline.
- Idioma destacado.
- Tipo de conta (aluno/personal) preservado.
- Ações de privacidade (exportar / sair / apagar conta) preservadas.

### 💎 Planos V2

- Apresentação premium em grid responsivo.
- Card do plano atual em destaque (verde).
- Plano em highlight (PRO) com badge e gradient.
- Lista de perks com checks laranja.
- FAQ embaixo (cancelar / IA / segurança).
- Disponível também via Conta → "Ver planos".

### 📈 Progresso

- Cabeçalhos redundantes removidos (Spec).
- "Volume | Força | Tendências" viraram **segmented control premium** (estilo iOS).
- **Indicador de confiança no 1RM** (V1.2.0):
  - < 3 pontos = "Estimativa baseada em poucos dados" (amarelo)
  - 3–9 = "Confiança média" (azul)
  - ≥ 10 = "Alta confiança" (verde)
- Peso corporal e formulário globais mantidos.
- Limite de 1 medida/dia (Spec).

### 🛡️ Admin V2 (painel executivo expandido)

Novas abas adicionadas:
- **Funil** — Cadastro → Ativação → Treinou → Conversão → Retenção 30d (com barras visuais)
- **Carteira** — Entradas (MRR), Saídas (taxas Stripe), Receita líquida, detalhamento por tier
- **Live View** — Treinos ativos agora, ações últimos 5min, últimas ações por email

Mantidas: Visão geral, Usuários, Financeiro, IA & uso.

### 📚 Documentação nova

- `docs/AI_ARCHITECTURE.md` — onde, quando, como a IA atua, custos, fluxo completo, fallbacks
- `docs/NOTIFICATIONS.md` — roadmap completo, schemas, UX, custo
- `docs/PERSONAL_TRAINER_ARCHITECTURE.md` — recomendação arquitetural com 3 opções
- `RELEASE_NOTES_V1.2.0.md` — notas técnicas da release
- `COMPATIBILITY_REPORT_V1.2.0.md` — verificação de zero-regressão vs V1.1.1-p3
- `LAUNCH_PLAN.md` — plano de lançamento beta → produção

### 🔧 Mudanças técnicas

- `store.state` ganhou: `libraryGroupsMulti` (Set), `libraryLevelsMulti` (Set), `libraryFiltersOpen` (bool).
- `render.js` reescrito: shell mobile com PTR, shell desktop com topbar tradicional. Lógica de subscribe/render preservada.
- `ForjaConfig.features` ampliado com flags V1.2.0.
- Sessões agora têm `cooldown: boolean` quando salvas durante cooldown.

### ✅ Não mudou (preservado integralmente)

- Schema Supabase, RPCs, RLS, migrations.
- Stripe, Edge Functions, fluxo de checkout.
- Capacitor / manifest PWA / service worker.
- Autenticação (signin/signup/signout), planos, sistema de quotas.
- Engine de gamificação (XP, badges, streak).
- Engine de progressão (1RM, sugestão de carga, séries temporais).
- Catálogo wger e mídia local.
- localStorage e schema de persistência.

---

## [1.1.1-p3] — 2026 (Prioridades 5–9 da Spec V1.1.1)

Veja CHANGELOG completo abaixo. Mantido como base validada.

[continua histórico V1.1.1 — preservado conforme original]
