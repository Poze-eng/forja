# Como explicar a arquitetura de IA da FORJA

Este guia ajuda a apresentar, em linguagem simples ou técnica, como a parte de inteligência artificial da FORJA foi pensada e implementada. Ele distingue o que já funciona no app do que ainda depende de configuração ou validação externa.

## Resumo honesto em uma frase

> A FORJA combina regras determinísticas no app com um gerador server-side para OpenAI. O servidor e os limites estão implantados, mas a geração real só é ativada depois que a chave OpenAI for adicionada aos secrets do Supabase; até lá, o app informa e usa o simulador local.

## Explicação curta para uma conversa ou apresentação

> Eu desenvolvi a arquitetura de personalização de treinos da FORJA para funcionar em etapas. Primeiro, o app usa regras determinísticas para sugerir exercícios, divisão semanal e progressão de carga sem depender de serviços externos. Também existe um simulador local que monta planos a partir do objetivo, nível, disponibilidade e equipamentos do aluno, permitindo usar e testar a experiência sem custo de API.
>
> Para evoluir isso para IA generativa, preparei uma integração server-side: o app autenticado solicita a geração a uma Edge Function no Supabase; essa função consulta o perfil permitido, monta um prompt e pode chamar a OpenAI sem expor a chave no navegador. A resposta é transformada em um plano que o app consegue salvar e apresentar.
>
> A integração só chama o provedor quando a chave existe. Limites de cota e orçamento são aplicados no servidor, e respostas inválidas ou erros não são apresentados como sucesso de IA.

## Explicação técnica, em aproximadamente dois minutos

> A arquitetura separa a lógica do produto do provedor de IA. No cliente, o onboarding reúne preferências e o repositório solicita a geração ao servidor. `planGeneratorMode` está em `edge_function`; enquanto `OPENAI_API_KEY` estiver ausente, o servidor sinaliza indisponibilidade e o app usa a engine local sem chamada paga.
>
> A personalização clássica continua útil mesmo sem um LLM. A engine de treino escolhe templates e divisões com base em objetivo, nível, dias disponíveis e equipamento. Já as sugestões de carga e estimativas de 1RM são cálculos determinísticos de progressão, não inteligência artificial generativa.
>
> A Edge Function autentica a sessão, aplica a cota semanal e o teto mensal, busca o perfil no servidor e valida a resposta estruturada da OpenAI antes de salvar o plano. A chave fica exclusivamente nos secrets do Supabase. A geração real depende de cadastrar a chave e validar uma geração de QA.

## Como o fluxo funciona

### Caminho atual: Edge Function com fallback explícito

1. O aluno preenche o perfil de treino no onboarding.
2. A tela pede ao repositório a criação do plano.
3. O repositório chama `generate-workout` com o token Supabase.
4. Sem `OPENAI_API_KEY`, o servidor retorna indisponibilidade e o app usa a engine local, identificando o plano como simulado.
5. Com a chave, o servidor valida autorização e orçamento, chama a OpenAI, valida o plano e o salva.
6. Erros reais são explícitos e não são convertidos em sucesso simulado.

### Geração por modelo no servidor

A Edge Function e as migrations de controle foram implantadas na RC2.13. A geração real permanece desativada até o responsável cadastrar `OPENAI_API_KEY` nos secrets do Supabase.

1. O app, com uma sessão Supabase, invoca `generate-workout`.
2. A Edge Function valida a identidade pelo token Supabase.
3. A função lê o perfil associado à identidade autenticada.
4. Ela constrói um prompt com objetivo, nível, dias disponíveis, equipamentos e restrições registradas.
5. O servidor chama a API da OpenAI usando uma chave guardada nos secrets do Supabase.
6. A função interpreta a resposta e salva o plano em `workout_plans`.
7. O app recebe o resultado e pode mostrá-lo ao usuário.

O fluxo server-side está implantado, mas a chave do provedor ainda precisa ser adicionada manualmente aos secrets do Supabase. Sem a chave, não há chamadas pagas.

## O que é IA generativa e o que não é

| Recurso | Como funciona | Chama um modelo externo? |
|---|---|---:|
| Seleção e divisão de exercícios | Regras e templates da engine local | Não |
| Sugestão de carga | Regras sobre histórico, repetições e esforço | Não |
| Estimativa de 1RM | Fórmulas matemáticas de força | Não |
| Simulador local de plano | Combinação de templates e heurísticas; não é um LLM | Não |
| Edge Function de geração | Função publicada, pronta para OpenAI; exige o secret antes de chamar o provedor | Sim, somente com `OPENAI_API_KEY` configurada |

## Decisões de arquitetura que vale destacar

- **Separação de responsabilidades:** tela, repositório, regras locais e serviço externo não precisam ser a mesma camada.
- **Chaves fora do cliente:** credenciais de provedores externos pertencem aos secrets do servidor.
- **Modo local para desenvolvimento:** a equipe consegue validar a experiência sem gastar créditos nem depender da rede.
- **Alternativa de continuidade:** a arquitetura prevê um simulador como opção local, embora a política de fallback e as mensagens devam ser revisadas para não mascarar falhas da IA real.
- **Dados mínimos para personalização:** a proposta usa informações de treino do perfil; senhas nunca fazem parte do prompt.
- **Evolução por etapas:** primeiro plano de treino; chat, visão computacional e relatórios são ideias futuras, não funcionalidades que se deve declarar como disponíveis hoje.

## O que falta para ativar e validar IA real

- Verificar se `OPENAI_API_KEY` está configurada como secret no Supabase; se necessário, cadastrá-la sem expor seu valor.
- Fazer uma geração controlada com conta de QA e conferir resultado, quota e custos reais do provedor.
- Revisar o teto mensal padrão de US$ 10 se for necessário outro orçamento.

## Pontos de precisão ao apresentar o projeto

- Até confirmar a configuração e validar uma geração de QA, não afirme que a IA real está ativa para usuários.
- Diga **“simulador local baseado em regras”** quando se referir ao simulador.
- A sugestão de carga e o 1RM são algoritmos determinísticos; não os apresente como chamadas a um LLM.
- A Edge Function e as migrations 009/010 foram implantadas; o estado atual da chave OpenAI não foi reconfirmado nesta revisão.
- Um modelo pode sugerir uma programação de exercícios; não deve ser descrito como diagnóstico médico ou substituto de avaliação profissional.
- Não prometa economia, precisão clínica ou resultados específicos sem medições e validação que sustentem essas afirmações.

## Mapa do código

- `config/app-config.js` — seleciona `edge_function` e nomeia a função, mantendo fallback apenas para serviço ainda não configurado.
- `src/ui/screens/onboarding.js` — coleta informações e solicita a criação inicial do plano.
- `src/data/supabase-repository.js` — escolhe simulador ou Edge Function e integra o resultado ao usuário.
- `src/data/local-repository.js` — fluxo local sem serviços externos.
- `src/domain/workout-engine.js` — templates, regras locais e simulador de plano.
- `src/domain/progress-engine.js` — estimativas e sugestões determinísticas de progressão.
- `supabase/functions/generate-workout/index.ts` — integração server-side implantada para OpenAI.
- `supabase/migrations/009_ai_generation_budget.sql` — limite mensal, reservas, controle de tentativas e reembolso de cota quando a geração falha.
- `supabase/migrations/010_protect_profile_tier.sql` — impede alteração do tier comercial pelo cliente.

## Resposta pronta para entrevista

**Pergunta: “Como você arquitetou e desenvolveu a IA?”**

> Eu tratei IA como uma integração de produto, não como uma chamada direta do frontend a um modelo. Primeiro separei a personalização baseada em regras — que funciona localmente e custa zero — da geração com modelo de linguagem. O app coleta o contexto de treino, o repositório coordena o fluxo e uma Edge Function autenticada no Supabase conversa com a OpenAI, mantendo as credenciais fora do cliente.
>
> O servidor aplica cota semanal e teto mensal; respostas inválidas e falhas são explícitas. A chave OpenAI ainda precisa ser adicionada aos secrets do Supabase e uma geração controlada de QA precisa ser validada. Enquanto isso, o app identifica e usa o simulador local, sem chamada paga.

---

**Referência técnica:** [AI_ARCHITECTURE.md](./AI_ARCHITECTURE.md).  
**Estado descrito:** FORJA 1.2.2-RC2.13 — Edge Function e migrations implantadas; chave OpenAI pendente.
