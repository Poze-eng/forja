# FORJA — Relatório técnico RC2.5

**Versão:** 1.2.2-RC2.5  
**Data:** 2026-10-15  
**Base:** RC2.4  
**Status:** RC2.5 publicada no Netlify e verificada em produção; validações externas e em dispositivos físicos continuam pendentes.

## Resumo

Esta rodada corrige sintomas de cache/autenticação no ambiente local, acesso direto ao painel admin, navegação do drawer de perfil e rolagem da tela de treino. A Conta agora separa Perfil e Configurações em painéis compactos. O servidor local foi substituído por um servidor Node sem dependências, restrito ao loopback.

## Alterações

- `npm run serve` executa `scripts/serve.js` e atende em `127.0.0.1:8080` por padrão. `PORT` pode selecionar outra porta. Não depende de Python nem expõe o servidor à rede local.
- A pasta do aplicativo passou a se chamar `FORJA_v1.2.2_RC2.5`.
- A recuperação de senha em modo local retorna uma mensagem clara para usar a versão online; a recuperação por email real continua no repositório Supabase.
- O navegador verifica atualizações do Service Worker sem cache HTTP e recarrega após um novo worker assumir o controle. No modo de simulação em host local, o worker busca os arquivos direto do servidor para não servir scripts obsoletos.
- `#/admin` abre a tela após login, inclusive antes do onboarding. Contas não autorizadas veem “Acesso restrito”. A ação no perfil fecha o drawer antes de navegar.
- A allowlist de interface inclui o segundo endereço solicitado. Ela não é autorização server-side.
- Perfil e Configurações usam abas com navegação por teclado. Idioma, tipo de conta, dados/privacidade e administração ficam no painel de configurações.
- A página de treino usa `overflow-x: clip`; o eixo vertical permanece visível no documento e a barra de ação mantém comportamento sticky.
- A interface deixou de apresentar o modo de dados e o nome do ambiente.

## Diagnóstico confirmado

- Quando a página foi verificada, `127.0.0.1:8080` não tinha servidor respondendo. A tela incompleta no navegador era compatível com processo local parado.
- Um Service Worker antigo mantinha a configuração RC2.1 e o repositório local sem o método recente de recuperação. Após a atualização da página/worker, o navegador passou a usar RC2.5 e o método ficou disponível.
- O modo local não envia emails. A mensagem agora explica essa limitação, em vez de mostrar `resetPasswordForEmail is not a function`.
- A rolagem vertical do documento funciona com a lista longa de exercícios; o container da página não cria uma rolagem vertical aninhada.

## Validação executada

- `node --check` em todos os arquivos JavaScript do projeto.
- Parsing de `package.json` e `public/manifest.webmanifest`.
- Smoke test do servidor local: HTML, config, repositories, tela de Conta e Service Worker responderam.
- No navegador, teste do erro explicativo de recuperação local.
- Teste de acesso direto ao admin para as duas contas autorizadas, inclusive com onboarding pendente; teste de acesso restrito/atalho oculto para conta comum.
- Teste de abertura do admin pela aba Configurações, confirmando fechamento do drawer.
- Teste das abas Perfil/Configurações e da ausência de detalhes de modo na UI.
- Viewport móvel emulado: oito cards de exercício, rolagem do documento e barra sticky verificados.
- Publicação de produção no projeto Netlify `fitforja` (deploy `6ad03379b18b5b09ecf8be95`) concluída; `https://fitforja.netlify.app/`, `config/app-config.js` e `service-worker.js` confirmados em RC2.5.

## Pendências que exigem acesso externo ou dispositivo físico

- Envio real de recuperação, SMTP e allowlist de Redirect URLs no Supabase.
- Listagem global de usuários: requer Edge Function/RPC com verificação de admin no servidor; RLS permanece intacta.
- QA em aparelhos físicos iOS/Android e navegadores reais.
- IA real: não foi ativada. Configurar secrets e validar custo, quota e Edge Function antes de habilitá-la.
- Migration 004, Stripe e webhook continuam dependentes de validação no ambiente Supabase/Stripe.

## Checklists

Os itens locais comprovados estão marcados em `docs/OPERACAO/QA_CHECKLIST.md`. Tarefas de roadmap, configuração externa, release e testes em hardware continuam pendentes nos documentos correspondentes; não foram marcadas como concluídas sem evidência.
