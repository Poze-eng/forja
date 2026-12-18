# FORJA — Pesquisa e Redesenho da aba Progresso (RC2)

Data da revisão: 2026-10-10.

## Decisões implementadas

- Resumo de treinos na semana, séries nos últimos 30 dias e maior carga registrada.
- Séries semanais, mensais e anuais apresentadas como contagem, sem somar `kg × reps`.
- Progressão por exercício acompanha a maior carga registrada por dia e mantém repetições como informação separada.
- Registros são exibidos como `reps × carga` (por exemplo, `10 × 90 kg`); nenhum 1RM estimado é apresentado.
- O dashboard mostra consistência por séries, a maior carga do último treino e a fração do plano semanal concluída.
- Dados históricos `total_volume` permanecem armazenados para compatibilidade com relatórios antigos e regras existentes de XP; não são exibidos como métrica de Progresso.
- Estados vazios e notas de transparência continuam indicando quando não há dados suficientes.

## Organização visual

Hierarquia: resumo → abas Séries/Carga & reps/Tendências → gráficos → medidas corporais. A carga é comparada com carga, e repetições são mantidas em separado. Números usam a identidade tipográfica já existente e os gráficos seguem responsivos.
