# FORJA — Programa de Afiliados / Parceria

> **Status: PLANEJAMENTO. Não implementado.** Apenas estratégia.

## Modelo proposto
- Personal indica aluno → assinatura paga ativa o vínculo.
- Comissão: **65%** do valor líquido de cada cobrança recorrente.
- Pagamento mensal, enquanto a assinatura permanecer ativa.

## Como funciona
1. Personal recebe link único: `https://app.forja.app?ref=COACH_CODE`
2. Aluno se cadastra → backend registra `referred_by = COACH_CODE`
3. Aluno assina plano pago → Stripe webhook dispara cálculo de comissão
4. No final do mês, FORJA paga ao personal via PIX/transferência

## Tracking (futuro)
- Cookie `forja_ref` (90 dias) ao acessar com `?ref=`
- Campo `profiles.referred_by` populado no signup
- Tabela `coach_commissions` (ver `ROADMAP_COACH_MODE.md`)

## Regras
- Comissão só sobre o valor líquido (após taxa Stripe ~4,99% + R$ 0,39)
- Em cancelamento, comissão para no próximo ciclo
- Em reembolso, comissão é estornada
- Personal precisa ter perfil verificado (CPF, dados bancários)

## Fluxo de pagamento
1. Dia 5 de cada mês: cálculo do mês anterior
2. Dia 10: relatório enviado por email ao personal
3. Dia 15: pagamento via PIX
4. Histórico no painel `?app=personal → Financeiro`

## Métricas a acompanhar
- LTV médio por aluno indicado
- CAC vs comissão paga (lucro líquido por aluno)
- % de aderência (alunos indicados que se mantêm 30/60/90 dias)
- Top 10 personais por receita gerada

## Cláusulas legais (rascunho)
- Programa pode ser alterado com 30 dias de aviso
- FORJA se reserva o direito de auditar indicações suspeitas
- Sem auto-indicação ou indicação fraudulenta
