# FORJA — Relatório técnico RC2.5.2

**Versão:** 1.2.2-RC2.5.2  
**Data:** 2026-10-15  
**Base:** RC2.5.1  
**Status:** RC2.5.2 publicada, configuração de URLs corrigida e email de Samara confirmado; falta validar login/painel no endereço público.

## Diagnóstico confirmado

Samara abriu um link de confirmação que tentava retornar para localhost. No projeto correto do Supabase `ufhvsreykschoyxdtprg`, a configuração mostrava:

- Site URL: `http://localhost:3000`
- Redirect URLs: nenhuma

Por isso o email de confirmação usou um destino que não estava disponível para a usuária.

## Correções aplicadas

- Site URL do Supabase agora é `https://fitforja.netlify.app`.
- Redirect allowlist inclui `https://fitforja.netlify.app/**`.
- `signUp` passa `emailRedirectTo` explicitamente para a URL pública do app (`ForjaConfig.appUrl`), evitando depender do padrão do projeto.
- A conta da Samara já existe no Supabase e não deve ser criada novamente.
- O link de confirmação antigo foi aberto. Embora o navegador tenha tentado ir para localhost, o Auth agora registra `confirmed_at` e `last_sign_in_at` em 14 Oct, 2026 23:43 (horário do Dashboard).

## Validação realizada

- O Dashboard confirmou a gravação da nova Site URL e exibiu a allowlist com o domínio público do app.
- Teste isolado do repositório confirmou que `signUp` envia `emailRedirectTo: https://fitforja.netlify.app/` e normaliza o email.
- Verificação local de sintaxe passou para o repositório e Service Worker.
- A versão `1.2.2-RC2.5.2` foi publicada no Netlify e confirmada via HTTP nos assets de produção.
- O usuário de Samara aparece confirmado e com horário de último login atualizado; não reenviar confirmação.

## Próximos passos

1. Samara deve abrir `https://fitforja.netlify.app` (não localhost) e entrar com o email e a senha que cadastrou.
2. Validar que a tela inicial carrega e que o painel admin está visível para `samaranunes2023@icloud.com`.
3. Se a senha não for aceita, usar “Esqueci minha senha” no endereço público; o link de recuperação já solicita retorno à URL oficial.

## Segurança

O redirect está limitado ao domínio oficial do app, sem allowlist ampla para qualquer host. Nenhuma confirmação foi forçada manualmente, nenhuma conta duplicada foi criada e nenhuma policy RLS foi alterada.
