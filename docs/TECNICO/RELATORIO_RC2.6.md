# FORJA — Relatório técnico RC2.6

**Versão:** 1.2.2-RC2.6  
**Data:** 2026-10-15  
**Base:** RC2.5.2  
**Status:** RC2.6 publicada no Netlify; smoke tests locais e validação dos assets públicos concluídos. QA em aparelhos reais e serviços externos permanece pendente.

**Deploy Netlify:** `6ad09088541f7ebbda7fb016` — `https://fitforja.netlify.app/`

## Entregas

- Adicionado tema claro token-based, com alternância em Conta → Configurações e persistência no dispositivo. A preferência é aplicada no `<head>` para evitar flash no tema escuro.
- Corrigido o fechamento do drawer Perfil: a rota anterior é restaurada em vez de sempre retornar ao Dashboard.
- Painel admin renderiza novamente quando a store muda. O conjunto de dados permanece limitado pela sessão e pelas policies RLS; isso não implementa uma lista global.
- Ocultada a ação de gerenciar assinatura no plano FREE, que não possui assinatura para gerenciar.
- Revisadas as descrições PRO e PRO+ para remover chat IA, relatório por email e suporte prioritário não implementados.
- Gerações feitas pelo simulador no repositório Supabase agora passam por `consume_quota`; a geração inicial isenta mantém a regra existente.
- Texto de geração foi ajustado para não apresentar o simulador local como IA externa ativa.
- Cadastro em modo local informa entrada imediata e não exibe instrução falsa de confirmação por email.
- Conta → Configurações apresenta a política atual de notificações. Não solicita permissão do sistema enquanto push não estiver ligado a entrega funcional e opt-in explícito.
- Checklist de QA recebe casos RC2.6; versão e cache do Service Worker avançam para invalidar os assets anteriores.

## Limites mantidos intencionalmente

- A IA real segue em simulador local até configuração e validação de provedor, segredos, cotas server-side e custos.
- Email transacional de boas-vindas separado depende de SMTP/provedor de envio. A confirmação de cadastro pode ser apresentada com branding; não se deve anunciar entrega até validar o envio real e o domínio.
- O Dashboard Supabase bloqueia a edição dos templates padrão enquanto SMTP customizado não estiver configurado. O DNS público de `fitforja.app` não tem registros encontrados; domínio e acesso ao DNS precisam ser resolvidos antes de apontar Netlify/Resend.
- Push FCM/APNs não está ativo; solicitar permissão sem inscrição e servidor de entrega seria enganoso.
- O domínio `fitforja.app` ainda não foi conectado nem recebeu alterações DNS. O endereço público vigente continua `https://fitforja.netlify.app`.
- A administração não recebe acesso global nem altera policies RLS.
- Preparação Capacitor/PWA não equivale a builds assinados ou aprovação nas lojas.

## Verificação a executar

- `node --check` dos arquivos JavaScript alterados, JSON do package/manifest/Capacitor e existência da folha RC2.6 passaram.
- Smoke test no navegador: cadastro local, alternância/persistência do tema, navegação Perfil/Configurações, drawer em Início/Progresso, rota admin não autorizada e planos FREE/PRO.
- Produção: HTML, configuração, Service Worker e folha de estilos RC2.6 responderam HTTP 200 e contêm a versão esperada.
- QA real em aparelhos iOS/Android permanece pendente.
