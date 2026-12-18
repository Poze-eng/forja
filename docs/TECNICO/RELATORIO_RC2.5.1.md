# FORJA — Relatório técnico RC2.5.1

**Versão:** 1.2.2-RC2.5.1  
**Data:** 2026-10-15  
**Base:** RC2.5  
**Status:** RC2.5.1 publicada e verificada em produção; confirmação de email de Samara pendente.

## Correções

- A busca do usuário atual no store agora compara emails sem diferenciar maiúsculas/minúsculas.
- Ao carregar o perfil autenticado, o email da sessão Supabase é normalizado e usado como identidade, evitando que um valor antigo/inconsistente no perfil gere “Acesso restrito”.
- O erro `email rate limit exceeded` agora explica que o limite do projeto é 2 envios por hora com o SMTP padrão e orienta verificar a caixa de entrada/spam antes de repetir.

## Diagnóstico da conta Samara

- O usuário `samaranunes2023@icloud.com` já existe no Supabase Auth; não foi criada uma conta duplicada.
- O registro está sem `confirmed_at` e sem `last_sign_in_at`; portanto, a conta ainda não completou a confirmação nem registrou login.
- O projeto usa o envio de email padrão do Supabase. O SMTP personalizado está desativado e o limite configurado de envio é 2 emails por hora.
- O Dashboard recusou o reenvio da confirmação com `email rate limit exceeded` (HTTP 429).
- A confirmação de email não foi contornada manualmente. Samara precisa confirmar o endereço pelo link válido para poder entrar com a senha criada no cadastro.

## Validação

- `node --check` em `src/core/store.js` e `src/data/supabase-repository.js`.
- Teste isolado confirmou resolução do perfil para email com diferença de capitalização.
- Inspeção do registro e do estado do provedor SMTP no Supabase Dashboard.
- Produção Netlify `fitforja`: HTML, configuração e Service Worker confirmados em `1.2.2-RC2.5.1`.

## Próximos passos necessários

- Configurar SMTP transacional próprio no Supabase para remover a dependência do limite baixo do serviço padrão; credenciais devem ser inseridas diretamente no Dashboard e nunca compartilhadas no chat.
- Após o período de limite ou com SMTP ativo, enviar confirmação para `samaranunes2023@icloud.com`; a usuária deve abrir o link e entrar com a senha que escolheu no cadastro.
- Confirmar o login e a visibilidade do painel admin para Samara.

## Segurança e escopo

A lista `ForjaConfig.admins` continua sendo uma regra de visibilidade client-side, não autorização server-side. Nenhuma policy RLS foi alterada, nenhum privilégio de backend foi concedido e nenhuma confirmação de email foi forçada.
