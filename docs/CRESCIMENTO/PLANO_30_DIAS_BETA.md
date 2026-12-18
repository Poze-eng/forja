# FORJA — Plano operacional de 30 dias

## Objetivo
Levar o FORJA de beta tecnico promissor para beta fechado profissional, com medicao, rotina de release e base de monetizacao pronta.

## Semana 1 — Hardening e ambiente
- Configurar Supabase, migrations 001-003 e Edge Functions principais.
- Publicar front em staging.
- Validar auth, onboarding, treino, historico, progresso e billing.
- Ativar PostHog e eventos principais.
- Revisar checklist de QA antes de qualquer convite.

## Semana 2 — Beta fechado pequeno
- Convidar 10 a 15 testadores da persona principal.
- Medir: onboarding concluido, primeiro treino, treinos/semana, feedback enviado.
- Rodar 2 janelas de triagem por semana: bugs criticos, bugs medios, melhoria de UX.
- Corrigir o que afeta ativacao e conclusao do treino.

## Semana 3 — Beta com monetizacao preparada
- Habilitar Stripe em ambiente de producao controlada.
- Testar paywall contextual quando o FREE atingir limite.
- Testar customer portal, upgrade e downgrade.
- Abrir para mais 20 a 30 usuarios.

## Semana 4 — Validacao de receita
- Oferecer founder plan ou beta pago leve.
- Medir free para paid, uso por plano, churn inicial e feedback dos pagantes.
- Priorizar apenas features que aumentem retencao e receita.

## Ritmo semanal do dono
- Segunda: revisar metricas, bugs criticos e plano da sprint.
- Quarta: revisar feedback qualitativo e decidir cortes.
- Sexta: publicar release e atualizar changelog.

## Criterios de sucesso do ciclo
- Activation > 35%
- Pelo menos 10 usuarios com 2+ treinos/semana
- Primeiro grupo de pagantes validado
- Zero bug critico aberto no fluxo: login -> onboarding -> treino -> historico -> billing
