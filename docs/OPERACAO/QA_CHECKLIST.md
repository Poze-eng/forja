# QA checklist

Use este roteiro antes de compartilhar com testadores. Para o smoke test sem serviços externos, execute `npm run serve` e abra `http://127.0.0.1:8080/?mode=local`. Checkout, auth Supabase e webhook só podem ser validados em staging com as respectivas credenciais.

## FORJA - LANÇAMENTO 2027 — checklist atual

- [ ] Antes do lançamento comercial, confirmar cadastro por email, onboarding completo e persistência com conta de QA.
- [ ] Validar painel administrativo, recuperação de senha, checkout e webhook em ambiente de teste; confirmar o modo Stripe antes de qualquer compra.
- [ ] Validar envio de email e configurações Auth/SMTP atuais sem expor segredos.
- [ ] Testar instalação, atualização e funcionamento offline do PWA, além de dispositivos iOS e Android reais.
- [ ] Após publicar esta organização, conferir o nome de lançamento, os assets e o Service Worker em produção.
- [x] Em 27/12/2026, a correção de onboarding `cdb45e0` foi confirmada nos arquivos públicos; o PostgREST reconheceu as colunas de perfil usadas pelo app.

## Histórico da RC2.14 — registros da preparação

Os itens abaixo registram observações de rodadas anteriores e podem conter pendências já resolvidas ou informações que mudaram. Não representam o status atual sem nova verificação.

- [ ] Configurar confirmação obrigatória de email no projeto Supabase e SMTP de entrega; testar signup, confirmação e login. Verificação remota em 2026-10-15: `Confirm email` está desligado e SMTP próprio ainda não está configurado.
- [ ] Aplicar migration 011 e publicar `admin-dashboard`, `admin-manage-users` e `generate-workout`; testar acesso Admin com email confirmado e rejeição de conta sem confirmação.
- [x] Conferir migration remota em modo dry-run: somente `011_require_verified_admin_emails.sql` está pendente; nenhuma alteração foi aplicada.
- [x] Smoke responsivo das 13 telas em 320, 374, 390, 768, 1024 e 1280 px sem overflow horizontal; seletor Admin conferido por clique e navegação por teclado.
- [x] Folha muscular dentro do viewport em 320, 375 e 390 px; gating local verificado para FREE (CTA), PRO, ADMIN e isento (controles de foco).
- [x] Avatar da folha respeita sexo do perfil nos casos masculino/feminino; o filtro de foco Peito reduziu o catálogo de 178 para 26 exercícios.
- [x] SVG do mapa contém alvos distintos para foco principal (cor de marca) e complementar (tom atenuado); validar visualmente cada exercício/região continua pendente.
- [x] Smoke do treino confirmou bloqueio/liberação sequencial, pulo único e ações de estender/pular o descanso; a conclusão foi validada separadamente com sessão sintética.
- [x] Card de conclusão aceitou foto, título e legenda personalizados e gerou PNG válido com métricas/duração; compartilhamento nativo do dispositivo ainda não foi testado.
- [x] Prévia circular de foto aceitou zoom/enquadramento; recorte JPEG foi salvo e manteve-se após recarregar no repositório local.
- [x] Central de notificações validada com badge, leitura ao abrir e fechamento pelo sino e por Esc; o popup de conquista também gerou um aviso não lido que apareceu na central.
- [ ] Testar tema claro/escuro, leitor de tela/teclado, viewport estreita e Service Worker/cache RC2.14.
- [ ] Revisar paths e imports antes de qualquer limpeza/reorganização; não remover fonte, receitas, migrations ou arquivos de operação.
- [ ] Não publicar até configurar SMTP/confirmar email e validar o onboarding por email; sem isso, as verificações server-side de email confirmado não protegem contra cadastros não verificados.

## RC2.13 — validação de conta, compartilhamento e IA

- [x] JavaScript alterado passou em `node --check`; diagnósticos do editor sem erros nos arquivos de aplicação e Edge Function.
- [x] Migrations 009 (reservas de orçamento e reembolso de cota em falhas) e 010 (tier não alterável pelo cliente) aplicadas e registradas no Supabase.
- [x] Edge Function `generate-workout` publicada mantendo verificação JWT; requisição sem token foi recusada com HTTP 401.
- [x] Smoke local do onboarding: nome + sexo masculino avançou sem erro falso; “Voltar” preservou o sexo e modalidade aceitou Musculação + Corrida.
- [x] Smoke local do treino: salvar uma série abriu o card de compartilhamento; gerar o card sem foto baixou a imagem e levou ao Histórico com uma única sessão.
- [x] Smoke local do perfil: selecionar, pré-visualizar, salvar e recarregar manteve a foto do perfil no repositório local.
- [x] Admin em viewport estreita (300 px): trocar de aba com clique/teclado manteve a aba selecionada visível na faixa horizontal.
- [x] Publicar frontend RC2.13 no Netlify (deploy `6ad12b56a962f014f878e9b6`); versão, Service Worker, CSS, telas, scripts e assets principais responderam HTTP 200.
- [ ] No aparelho/QA autenticado, verificar foto/câmera no modal do treino e compartilhamento nativo; o smoke local cobriu somente card sem foto e download.
- [ ] Confirmar que “Concluir sem compartilhar” leva ao Histórico sem duplicar sessão.
- [ ] Com conta de QA Supabase, salvar foto e enquadramento, recarregar e confirmar persistência; não usar a conta principal para testes destrutivos.
- [ ] Simular falha/sucesso da exclusão em conta temporária; confirmar retorno ao login e cancelamento da assinatura apenas no fluxo de QA.
- [ ] Navegar as abas Admin com toque/scroll e teclado; verificar que a seleção permanece visível e não dispara recarga do dashboard.
- [ ] A geração OpenAI real depende de cadastrar `OPENAI_API_KEY` nos secrets do Supabase. Até isso ocorrer, verificar fallback identificado como simulado; não inserir a chave no código ou neste checklist.
- [ ] Após cadastrar a chave, fazer uma geração única com conta de QA e conferir schema, quota, orçamento e cobrança do provedor.

## RC2.8 — pré/pós-deploy

- [x] Cadastro local conclui sem chamar `sendWelcomeEmail` quando `?mode=local` seleciona o repositório local.
- [x] Onboarding grava mais de um objetivo e mantém o primeiro como objetivo principal do gerador atual.
- [x] Conta FREE com plano de cinco dias vê os quatro treinos incluídos e uma prévia desfocada do dia adicional; o CTA abre Planos.
- [x] Selecionar diretamente o dia adicional no Treino mostra a prévia/CTA, não os exercícios premium.
- [x] Ao atingir o limite local de quatro treinos, tentar finalizar não credita XP, não limpa séries registradas e não duplica a sessão.
- [x] A conclusão do Plano ativo usa séries registradas versus séries planejadas, sem contar uma sessão parcial como treino completo.
- [x] Conquistas com critério repetido (`first_set`, `first_week`, `comeback`) removidas; múltiplas conquistas legítimas da mesma sessão são resumidas em um popup.
- [x] Sequência da migration corrigida: objetivos em `006_profile_goals.sql`; migration `005_welcome_email_deliveries.sql` preservada.
- [x] Migration `006_profile_goals.sql` confirmada aplicada no banco remoto pela lista de migrations Supabase.
- [x] Onboarding clean validado em viewport móvel pequeno e desktop emulado: sem overflow horizontal, estados selecionados acessíveis, seleção múltipla e avanço de etapa funcionando.
- [x] `node --check` aprovado para os JavaScripts alterados; diagnóstico do editor sem erros.
- [x] Correção local pós-publicação: chamada `get_quota_status` é ignorada sem sessão e mantida para sessão autenticada; teste com repositório mockado passou.
- [ ] Incluir a guarda de sessão de quota no próximo deploy depois de concluir a revisão pendente; a RC2.8 pública atual não contém esta alteração local.
- [x] `ADMIN_EMAILS` configurado e `admin-dashboard` ativo no Supabase; chamada sem token respondeu 401.
- [ ] Validar usuários, funil e Live View do painel com uma sessão admin autenticada.
- [ ] Confirmar que `?invite=<qualquer-código>` em modo Supabase não promove uma conta a Personal; convites continuam desativados até validação server-side.
- [ ] Antes do próximo deploy, revisar e aplicar `007_admin_entitlements.sql`; validar limites PRO+ sem cobrança somente para os emails permitidos pela tabela privada, tanto em `get_quota_status` quanto em `consume_quota`.
- [ ] Validar no modo local: perfil mostra ADMIN/Isento; recursos PRO+ e dias de treino ficam acessíveis; sem checkout admin.
- [ ] Validar Nutrição nas telas mobile/desktop, CTA para Planos, cards de prévia FREE e estado “em preparação” em contas pagas.
- [ ] Validar botão “Ver planos” no drawer: deve fechar o drawer e abrir Planos; validar o sino nos breakpoints mobile/desktop, badge de não lidas, abertura da central e badge zerado.
- [ ] Validar as opções manuais de conta e rotina dentro da engrenagem, inclusive salvar no drawer e no deep link `#/settings`; confirmar que formulários não interferem entre si.
- [ ] Validar etapa de identidade no onboarding com nome + sexo masculino/feminino/outro; sexo deve aceitar uma única opção e permitir continuar sem erro falso.
- [ ] Confirmar por email uma conta nova, informar nome e uma das três opções de sexo e concluir o onboarding; validar também nova tentativa após falha ao salvar.
- [ ] Validar que multisseleção fica restrita a objetivos e histórico/modalidades; “Nenhum” em histórico é exclusivo.
- [ ] Validar “← Voltar” e “Continuar” em todas as etapas, preservando as respostas após ida e volta.
- [ ] Validar “Refazer onboarding” no drawer e na rota Conta: confirmar, fechar drawer, voltar à etapa 1 e persistir; cancelamento não deve alterar o usuário.
- [x] Frontend RC2.8 publicado no Netlify em `https://fitforja.netlify.app`; HTML, config, onboarding, CSS, patch RC2.8 e Service Worker retornam HTTP 200.
- [ ] Validar cadastro, checkout, email de boas-vindas e painel admin autenticado na versão pública; email depende de domínio Resend verificado e chave Sending válida.
- [ ] QA em aparelhos iOS/Android reais e entrega de push/alertas com app fechado permanecem pendentes.

## RC2.9 — publicação e validação

- [x] Migrations `006_profile_goals.sql` e `007_admin_entitlements.sql` aplicadas no Supabase; cache REST atualizado; allowlist privada não tem acesso por `anon` nem `authenticated`; RPCs de quota estão restritas a usuários autenticados e o helper interno não pode ser chamado diretamente.
- [x] ADMIN apresenta acesso integral/isento e não oferece checkout; verificado no modo local.
- [x] FREE vê prévia de Nutrição desfocada; CTA navega para Planos.
- [x] Onboarding: nome + sexo masculino persiste e avança; multisseleção de objetivos permanece; “Voltar” preserva escolhas.
- [x] “Refazer onboarding” fecha o drawer e inicia a etapa 1 após confirmação.
- [x] Sino testado no mobile e desktop; abrir a central marca avisos como lidos e zera o badge.
- [x] Botão “Ver planos” no perfil FREE fecha o drawer e navega para Planos.
- [x] Contas e notificações sintéticas de QA removidas do armazenamento local; app ficou deslogado.
- [x] `node --check` aprovado nos arquivos JavaScript alterados.
- [x] Publicar frontend RC2.9 (deploy final `6ad0e6f0759f55d7174b9ceb`) e verificar versão `1.2.2-RC2.9`, login e todos os 40 scripts HTTP 200 em `https://fitforja.netlify.app`; onboarding concluído e objetivos persistidos após recarga.
- [x] CTA da Nutrição abriu checkout PRO Mensal em sessão FREE autenticada; página não mostrou indicação de modo de teste. Nenhum dado de pagamento foi preenchido e nenhuma compra foi confirmada.
- [ ] Confirmar/configurar as chaves e preços Stripe em modo TEST antes de completar um pagamento de teste; não concluir compra enquanto o modo estiver incerto.
- [ ] Investigar falha do email de boas-vindas (`502 / WELCOME_EMAIL_SEND_FAILED`) observada no cadastro; a conta foi criada e não houve reenvio.

## RC2.10 — nutrição e painéis (publicada em 2026-10-15)

- [x] Integridade do catálogo: 71 receitas com ids únicos, ingredientes e preparo; macros disponíveis em 64. Smoke test local abriu detalhe de receita.
- [x] Teste local das categorias Pré/Pós/Dia a dia e filtros de café da manhã, almoço, jantar, lanches e preparos.
- [x] FREE continua bloqueado com CTA para Planos; ADMIN acessa sem bloqueio.
- [x] Teste local do sino: badge some ao abrir; painel fecha no segundo clique, no ✕, backdrop e Esc, sem trocar a rota.
- [x] Objetivos & rotina em viewport móvel estreita: controles reorganizados e sem overflow horizontal.
- [x] Publicar RC2.10 no Netlify Drop (deploy `6ad0f2df9ef21d1ed5d3ce9f`); HTML, config, catálogo, tela de Nutrição, notificações, CSS e Service Worker retornam HTTP 200; HTML/config/SW identificam a versão RC2.10 e o catálogo informa 71 receitas.
- [x] Na publicação RC2.10, o material complementar ainda não estava disponível; foi recebido e integrado localmente na RC2.11.
- [ ] Não publicar antes da revisão do catálogo e validação responsiva.

## RC2.12 — isenção, painel de usuários e primeira visita da Nutrição

- [x] Aplicar migration 008 e registrar o histórico remoto até 008; a verificação autenticada das políticas RLS ainda está pendente.
- [x] Publicar Edge Functions `admin-manage-users`, `admin-dashboard`, `create-checkout-session`, `delete-account` e `stripe-webhook`; confirmar a presença dos secrets necessários e do allowlist `ADMIN_EMAILS`.
- [ ] Conceder isenção a uma conta de teste FREE e conferir acesso a Nutrição, Biblioteca, dias adicionais do plano e quotas PRO+; confirmar que role/papel continua `athlete` e painel Admin permanece bloqueado.
- [ ] Conceder isenção a uma conta de teste com assinatura Stripe ativa e confirmar cancelamento imediato no Stripe, sincronização do registro local e ausência de cobrança futura.
- [ ] Remover a isenção; confirmar tier FREE, limites FREE e que a assinatura cancelada não é reativada.
- [ ] Excluir permanentemente uma conta de teste; confirmar cancelamento Stripe, remoção do Auth/perfil e cascata de dados. Confirmar proteção contra exclusão de contas ADMIN allowlisted.
- [ ] Tentar iniciar checkout com isenção ativa; endpoint deve negar com HTTP 409.
- [x] Conferir em produção a primeira abertura da Nutrição e a sugestão derivada dos objetivos do perfil; testar localmente seleção de foco, resumo, alteração e exploração do catálogo com repositório isolado.
- [ ] Com conta de QA autenticada, confirmar persistência Supabase após recarga e resumo compacto após salvar.
- [ ] Usar “Alterar foco” e “Explorar tudo”; confirmar atualização dos filtros nas categorias, sem alterar objetivos de treino.
- [ ] Conferir macros e contagens do catálogo, acesso FREE existente, acessibilidade e layout em móvel/desktop e temas claro/escuro.
- [ ] Testar checkboxes de objetivos no perfil e no drawer, salvamento, múltipla seleção, teclado e responsividade.
- [x] Publicar RC2.12 após migration e funções; deploy Netlify `6ad11322f940f717638c5aff`. Confirmar versão RC2.12, tela de Nutrição e CSS/Service Worker publicados.

## RC2.11 — nutrição por objetivo (publicada em 2026-10-15)

- [x] Confirmar 150 receitas e IDs únicos; as 79 novas têm ingredientes, preparo e quatro estimativas nutricionais; divisão: 39 pré e 40 pós.
- [x] Padronizar as 71 receitas originais no esquema unificado; conferir todos os 71 números de página no PDF padronizado de 86 páginas e manter macros ausentes sem estimativa.
- [x] Validar sugestão por Hipertrofia/Emagrecimento, perfil com objetivos conflitantes e persistência da escolha manual (inclusive quando coincide com a sugestão inicial).
- [x] Exercitar filtros pré-treino com foco ganho/perda/todas e confirmar bloqueio/CTA FREE; ADMIN mantém o acesso completo.
- [x] Conferir no detalhe que macros parciais continuam visíveis e que os valores ausentes são explicados; testar busca e filtros de refeição.
- [x] Revisar visualmente avaliação e aviso de macros em desktop e viewport móvel estreita, nos temas claro e escuro; sem overflow horizontal.
- [x] Após autorização, publicar RC2.11 no Netlify Drop (deploy `6ad1050bfe4a55513b5895a2`) e confirmar versão, catálogo 71 + 79 (150) e os 55 assets locais referenciados retornando HTTP 200 em produção.

## RC2.7 — publicação e validações restantes

- [x] No Dashboard do projeto Supabase, **Confirm email** desativado e alteração salva.
- [x] Cadastro real controlado em produção criou sessão imediatamente; após recarregar, sessão, perfil FREE e quota continuaram carregados.
- [x] Signup Supabase simulado sem sessão: retorna o usuário e não tenta ler/inserir `profiles` com cliente anônimo; nenhuma chamada foi enviada ao Supabase real.
- [ ] Simular erro RLS durante a carga de perfil autenticada e confirmar apresentação clara do erro.
- [x] Sair pelo drawer em modo local encerra a sessão, fecha o drawer e retorna ao login.
- [ ] Sair pelo shell e simular falha do provedor para confirmar mensagem e reativação do botão.
- [x] Biblioteca: avançar de 1/8 para 2/8 página atualiza cards imediatamente.
- [ ] Biblioteca: aplicar filtros/busca em mais de 24 resultados e validar contagem, controles e primeira página.
- [x] Histórico com 13 sessões locais: avançar de 1/2 para 2/2 atualiza imediatamente.
- [x] Idioma abre opções e atualiza seleção; tema/conquistas acessíveis no cartão de perfil, galeria interativa acima do drawer.
- [x] Sino abre Configurações → Lembretes sem solicitar permissão push.
- [x] Tema claro aplicado à superfície do próximo treino; saudação de manhã conferida no navegador local.
- [x] Fluxo e Edge Function de boas-vindas Resend adicionados localmente, autenticados e idempotentes; nenhum email enviado durante QA.
- [x] Migration 005 aplicada no Supabase; tabela com RLS ativa e sem permissões para `anon`/`authenticated`.
- [x] Edge Function `send-welcome-email` publicada no Supabase com verificação JWT padrão habilitada.
- [x] `WELCOME_FROM_EMAIL` e `WELCOME_APP_URL` configurados como secrets; `fitforja.app` foi cadastrado no Resend para preparação.
- [ ] Email de boas-vindas: chamada autenticada chegou à Resend, que respondeu HTTP 403. O usuário confirmou que o domínio ainda não foi registrado; a consulta pública retorna NXDOMAIN e o registro Resend aguarda compra/registro do domínio e configuração DNS.
- [ ] Segurança Resend: as chaves de API exibidas durante a investigação foram revogadas. Criar uma chave nova com permissão **Sending access** e substituir `RESEND_API_KEY` nos secrets do Supabase sem compartilhar o valor.
- [x] RC2.7 publicada no Netlify em `https://fitforja.netlify.app` (deploy `6ad0a12b28978e7f138f232c`); HTML, CSS RC2.7, config, tela de auth e Service Worker retornam HTTP 200 e a versão publicada é RC2.7.
- [ ] Repetir a entrega de boas-vindas após verificar o domínio e substituir `RESEND_API_KEY`; nenhum email de boas-vindas foi entregue nesta rodada.
- [ ] Concluir onboarding/geração de plano do usuário temporário de QA após confirmar que a geração não consumirá créditos pagos.

## RC2.6 — validação desta rodada

- [x] Tema claro/escuro alterna e persiste após recarregar a página em navegador desktop.
- [x] Drawer de Perfil fecha e restaura a rota anterior (Início e Progresso).
- [x] Conta comum recebe acesso restrito ao navegar diretamente para `#/admin`.
- [x] Conta FREE não exibe gerenciamento de assinatura; cards exibem os benefícios configurados.
- [x] Notificações não pedem permissão enquanto push não tem entrega funcional.
- [x] Cadastro local entra no app sem instrução indevida para confirmar email.
- [x] Painel admin autorizável em mock local atualiza KPI após mudança na store; sem alegar leitura global do Supabase.
- [x] Tela de planos em viewport móvel emulado não apresentou overflow horizontal.
- [ ] Validar painel admin com dados Supabase reais e quotas no staging; atualização do KPI foi testada com store local.
- [ ] Validar layout em aparelho real; navegador desktop/mobile emulado não substitui QA iOS/Android.
- [x] RC2.6 publicada no Netlify; HTML, config, Service Worker e folha de tema RC2.6 retornam HTTP 200 e versão atual.
- [ ] Testes manuais em iOS/Android ainda pendentes.

## RC2.5 — execução verificada em 2026-10-15

- [x] `npm run serve` iniciou o servidor local e serviu HTML, configuração, repositórios, telas e Service Worker.
- [x] Atualização do Service Worker trocou scripts locais obsoletos pela RC2.5; os recursos de desenvolvimento são servidos sem cache de runtime.
- [x] Solicitação de recuperação em modo local informa que é necessário usar o serviço online; não ocorre erro de função ausente.
- [x] `#/admin` abre para as duas contas autorizadas, inclusive antes de concluir o onboarding; o atalho abre o painel e fecha o drawer.
- [x] Conta comum vê “Acesso restrito” ao abrir `#/admin` e não recebe o atalho de administração.
- [x] Abas Perfil/Configurações alternam os painéis; modo de dados/ambiente não aparece na interface.
- [x] Rolagem vertical e barra sticky verificadas em viewport móvel emulado (390 px); não substitui QA em aparelho real.
- [x] Sintaxe JavaScript e JSON do projeto verificadas.
- [x] RC2.5 publicada no Netlify e produção confirmada por HTTP; `app-config.js` lista os dois emails administrativos e o Service Worker está em RC2.5.
- [ ] Supabase: envio real, SMTP e Redirect URLs de recuperação ainda precisam ser verificados.
- [ ] Administração global: requer endpoint seguro com autorização server-side; RLS não foi alterada.
- [ ] QA manual em iPhone, Android e navegadores reais permanece pendente.

## Auth
- Criar usuario novo.
- Sair e entrar novamente.
- Tentar senha errada.
- Confirmar sessao persistida apos refresh.

## RC2.5.1 — correção de identidade e bloqueio de email
- [x] Busca do usuário autenticado no store não diferencia maiúsculas/minúsculas no email.
- [x] Perfil carregado usa o email da sessão Supabase, normalizado.
- [x] Erro `email rate limit exceeded` informa o limite e orienta não repetir envios.
- [x] RC2.5.1 publicada no Netlify e verificada em produção (HTML, config e Service Worker).
- [x] Inspeção do Auth no Supabase confirmou Samara já cadastrada, mas sem confirmação e sem login registrado.
- [x] Confirmação reenviada tentada no Dashboard; Supabase rejeitou pelo limite de emails.
- [x] Registro posterior do Supabase mostra confirmação de email e evento de login de Samara; não reenviar confirmação.
- [ ] Samara confirmar que consegue entrar hoje no endereço público e abrir o painel admin.

## RC2.5.2 — retorno de confirmação em produção
- [x] Inspeção do Supabase confirmou Site URL anterior `http://localhost:3000` e allowlist de Redirect URLs vazia.
- [x] Site URL do projeto Supabase atualizada para `https://fitforja.netlify.app`.
- [x] Redirect URL `https://fitforja.netlify.app/**` adicionado à allowlist do Supabase.
- [x] Cadastro passa explicitamente `emailRedirectTo` usando `ForjaConfig.appUrl`.
- [x] RC2.5.2 publicada; HTML, configuração, repositório de auth e Service Worker verificados em produção.
- [x] Site URL e allowlist de redirects do Supabase configuradas para `https://fitforja.netlify.app`.
- [x] Registro do Supabase mostra email de Samara confirmado e último login em 14 Oct, 2026 23:43; não reenviar confirmação.
- [ ] Samara entrar em `https://fitforja.netlify.app` com o email e a senha cadastrados; validar painel admin.

## Onboarding
- Validar cada etapa obrigatoria.
- Refazer onboarding em Conta.
- Confirmar que novo plano e gerado.
- Em modo Supabase PRO, validar geracao por IA.

## Treino
- Trocar dia de treino.
- Registrar series com peso e reps.
- Ver timer iniciar apos registro.
- Conferir sugestao de carga por exercicio.
- Finalizar treino sem serie deve bloquear.
- Finalizar treino com serie deve ir para Historico.
- Validar bloqueio de quota ao atingir limite do FREE.

## Progresso
- Abrir tela de Progresso.
- Validar grafico de volume semanal.
- Validar grafico de 1RM por exercicio.
- Adicionar medida corporal e confirmar atualizacao do grafico.

## Billing
- Abrir tela de Planos.
- Validar CTA de upgrade.
- Validar checkout (ou simulacao no modo local).
- Validar botao de Customer Portal.

## Dashboard
- Conferir total de treinos.
- Conferir volume total.
- Conferir XP.
- Conferir streak.
- Conferir quota exibida.

## Feedback
- Enviar feedback.
- Confirmar que aparece na tela.
- Exportar dados em Conta.

## Responsividade
- Testar desktop.
- Testar celular vertical.
- Testar texto longo em feedback.
- Testar charts e cards em largura pequena.
