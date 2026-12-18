# Configuração segura do painel administrativo

O painel de produção obtém usuários, sessões e quotas por meio da Edge Function `admin-dashboard`. A função valida o JWT do usuário e compara o email autenticado com uma allowlist exclusiva do servidor antes de usar a service-role key. Não remova nem afrouxe as policies RLS para habilitar essa tela.

## Passos de publicação no Supabase

1. A migration `supabase/migrations/006_profile_goals.sql` foi confirmada aplicada em 2026-10-15. A migration 005 continua usada pelo registro de emails de boas-vindas.
2. O segredo `ADMIN_EMAILS` foi configurado e a função `admin-dashboard` foi publicada em 2026-10-15.
3. Publicar o cliente web/PWA e conferir o painel nas abas Usuários, Funil e Live View com uma sessão admin autenticada. A função rejeita chamadas sem autenticação.

`SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` são fornecidos ao runtime das Supabase Edge Functions. A chave service-role nunca deve ser adicionada a `config/app-config.js`, ao navegador ou ao repositório.

O Live View lista sessões concluídas recentemente no banco; não é rastreamento de presença online ou de treinos em andamento.
