# FORJA - LANÇAMENTO 2027 — estado atual

Atualizado em 27/12/2026. A base local é o commit `cdb45e0`, acrescido de alterações ainda não publicadas. O nome da versão não significa aprovação para beta.

## Arquitetura e integrações

- Frontend estático em `index.html`, `src/`, `public/` e `config/`; roteamento e estado em JavaScript. O Service Worker mantém o shell PWA. `capacitor.config.json` preserva a integração móvel.
- `src/data/` contém os repositórios local e Supabase. O modo local é apenas para desenvolvimento e não comprova integração real.
- `supabase/migrations/` registra a evolução do esquema e `supabase/functions/` contém funções para administração, pagamentos, IA e email. Nunca exponha secrets no frontend.
- Em 27/12/2026, a migration 012 tinha sido executada manualmente, mas não estava no histórico remoto. Revise e reconcilie o histórico antes de qualquer `db push`.
- O checkout e o webhook usam Stripe. Não realizar compras sem confirmar modo de teste e ambiente.
- O avatar compartilhado em `src/ui/components/muscle-avatar.js` já contém regiões frontais e posteriores e distingue músculos primários/secundários. A qualidade visual, as subdivisões e a integração em todas as telas ainda precisam de refinamento e aprovação.
- Idiomas estão em `src/i18n/`; nem todos os textos das telas usam tradução. A central de notificações atual é local ao navegador, não uma central de comunicados remota.

## Verificado nesta etapa

- `npm run test:onboarding`, `npm run test:onboarding-profile`, `npm run test:muscle-avatar` e `npm run test:admin-dashboard`: passaram localmente.
- Navegador em modo local, com conta sintética: registrar uma série de 11 mostrou 9% na métrica e na barra; o indicador de conclusão ficou dentro da linha. Após recarregar, a série continuou no armazenamento local.
- No mesmo ambiente local, clicar em usuários totais abriu a listagem. A visualização de dados remotos e contas protegidas foi exercitada pelo teste automatizado, não por uma sessão administrativa real.
- A listagem administrativa tem busca por nome/email, filtros de plano e onboarding e páginas de 25 usuários. Os filtros e as páginas são aplicados no navegador aos dados já carregados; ainda não reduzem o volume transferido pelo endpoint.
- `npm run test:workout-timer` e `npm run test:achievement-notifications` também passaram localmente.
- A falha ao salvar uma série é informada e restaura os dados anteriores no exercício; o caso foi coberto por teste com repositório simulado.
- Com uma conta sintética local, foram exercitados pausa e retomada, descanso entre telas do app, arrasto e minimização, e gravação de uma duração sem o período pausado. A sessão de treino permanece apenas em memória e não sobrevive ao recarregamento.
- O cronômetro e suas opções foram verificados em cinco dimensões de viewport, inclusive orientação horizontal e largura efetiva de 256 px; também se verificou o término do descanso em outra tela com o treino pausado. Isso não substitui testes em aparelhos físicos.
- A edição de nome e foto foi exercitada em modo local, incluindo cancelamento e validação de nome vazio. O seletor foi aberto pelo clique; a imagem de teste foi fornecida ao campo de arquivo pelo teste. Ainda falta validar persistência em Supabase.
- `npm run test:settings-profile` cobre arquivo inválido/grande, seleção concorrente e falha de salvamento sem mutação do usuário, com dependências simuladas.
- Notificações individuais de conquistas e a abertura da conquista específica foram exercitadas localmente. Não representam comunicados administrativos.
- A navegação traduzida foi verificada ao mudar o idioma com o painel de perfil aberto; a tradução de todas as telas ainda está incompleta.

## Pendências que impedem aprovar beta

- Regressão adicional de pausa/retomada, descanso, conclusão e histórico, incluindo falhas de persistência, limites de tela e aparelhos reais.
- Avatar anatômico refinado e aprovado visualmente; foco da biblioteca e validação adicional dos detalhes de conquistas.
- Validar edição de perfil e foto no Supabase, concluir idiomas e testar login, email, recuperação e onboarding com contas reais de QA.
- Paginação e filtros administrativos no servidor para escala, revisão de métricas e comunicados com autorização no servidor, RLS, segmentação, entrega e auditoria. Não existe envio real de comunicados na implementação atual.
- A finalização remota de treino consome cota, salva sessão e salva perfil em operações separadas; uma falha intermediária pode deixar dados parciais. É necessária uma solução transacional e testes com banco isolado antes de aprovar beta.
- A migration local `013_atomic_workout_completion.sql` prepara uma função transacional e idempotente para sessão, histórico, cota e perfil; `npm run test:workout-atomic` exercita as migrations num PostgreSQL isolado com simulação de Auth. O frontend tem integração protegida por `supabase.atomicWorkoutCompletion`, que permanece **desativada**; a migration não foi aplicada e o fluxo remoto ainda usa operações separadas. Quando ativada após QA, uma confirmação pendente é mantida no armazenamento local do dispositivo para permitir repetição com o mesmo identificador. Validar o fluxo e a privacidade em um projeto Supabase de QA, revisar concorrência e segurança e reconciliar o histórico de migrations antes de qualquer ativação.
- `npm run test:workout-atomic-ui` cobre falha de rede, recuperação após recarregar e indisponibilidade de armazenamento com dependências simuladas. `npm run test:workout-atomic` também integra a tela e o repositório reais ao banco PGlite isolado, simulando perda da resposta após o commit e recuperação após recarregar; verifica sessão, histórico, cota e XP sem duplicação. Um teste no navegador usou apenas dados sintéticos e repositório simulado. Esses testes não validam concorrência entre dispositivos nem o serviço Supabase real.
- O bloqueio local de `saveUser` não interrompe gravações já enviadas nem escritas de outro dispositivo: uma atualização antiga do perfil pode sobrescrever plano ou XP após a transação. A verificação de plano na função protege apenas contra alterações já confirmadas antes da transação. É necessário definir e testar controle de concorrência no servidor para todas as gravações antes da ativação.
- A pendência armazena cópias do plano e dos dados da sessão no `localStorage`, acessível aos scripts da mesma origem e persistente no dispositivo. Dados inválidos bloqueiam a tela e exigem suporte; a recuperação segura e o tratamento de dados em dispositivos compartilhados ainda precisam ser definidos.
- QA autenticado em Supabase, Stripe em teste, PWA, Capacitor e aparelhos físicos; revisão das políticas RLS e integrações existentes.

Nenhuma migration foi aplicada e nenhum deploy foi feito nesta etapa. O pacote gerado anteriormente não contém estas correções; gere e valide um novo pacote somente após finalizar o trabalho e obter autorização de publicação.
