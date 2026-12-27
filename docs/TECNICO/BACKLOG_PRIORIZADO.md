# FORJA — Backlog priorizado por impacto x esforco

> Registro histórico de planejamento. Para as pendências atuais, consulte `docs/OPERACAO/QA_CHECKLIST.md` e `docs/CRESCIMENTO/ROADMAP.md`; instruções sobre não publicar se referem à revisão da época.

## RC2.8 — publicação e acompanhamento (2026-10-15)

### Concluído
- [x] Corrigir o cadastro em modo local para não chamar envio Supabase de email de boas-vindas.
- [x] Persistir objetivos múltiplos sem conflito de migrations: `006_profile_goals.sql`.
- [x] Redesenhar o onboarding com layout clean, cards minimalistas e estado selecionado acessível.
- [x] Aplicar na UI o limite FREE de quatro treinos por semana, prévia/CTA para dias adicionais e percentual de conclusão por séries previstas.
- [x] Evitar perda de XP/séries quando a quota recusa uma sessão.
- [x] Reduzir duplicidade de conquistas e consolidar desbloqueios simultâneos em um resumo.
- [x] Documentar QA local e bloqueios externos em `docs/OPERACAO/QA_CHECKLIST.md` e `docs/TECNICO/RELATORIO_RC2.8.md`.
- [x] Confirmar migration 006 aplicada no Supabase, configurar `ADMIN_EMAILS` e publicar `admin-dashboard`.
- [x] Na revisão pós-publicação, impedir RPC de quota sem sessão autenticada (correção local ainda não publicada).

### Validações restantes após publicação
- [x] Publicar cliente RC2.8 no projeto Netlify `fitforja` e confirmar versão/assets públicos.
- [ ] Fazer novo deploy somente depois de fechar os itens desta revisão e agrupar as correções; o usuário pediu explicitamente para não publicar agora.
- [ ] Validar usuários, funil e Live View com sessão admin autenticada; a rota foi verificada apenas quanto à rejeição sem token.
- [ ] Validar cadastro, checkout e quota na versão pública.
- [ ] Configurar domínio/DNS do Resend e uma chave nova de envio para habilitar email de boas-vindas. Não inserir segredos no código ou chat.
- [ ] QA visual em dispositivos iOS/Android reais.

### Não faz parte do bloqueio da RC2.8
- Push, alertas com app fechado e lembretes de calendário personalizáveis continuam desativados/pendentes; não anunciar como ativos.
- O funil mostra cadastro, onboarding, treino, conversão e retorno por treino; ainda não atribui origem de tráfego ou campanhas.

## P0 — Fazer agora
1. Garantir QA do fluxo principal em produção e aparelhos reais.
2. Validar paywall, checkout e portal no Stripe test mode.
3. Concluir a configuração e o teste do email de boas-vindas após verificar o domínio Resend.
4. Verificar usuários, funil e Live View na área admin com uma sessão autenticada.

## P1 — Alto impacto
1. Push notifications.
2. Onboarding reverso mostrando preview do plano antes do email.
3. PR celebration overlay.
4. Error tracking com Sentry.
5. Testes unitarios do dominio.

## P2 — Crescimento e diferenciacao
1. Videos/GIFs por exercicio.
2. Chat com personal IA.
3. Plano com reajuste semanal automatico.
4. Programa de indicacao.

## P3 — Escala
1. Capacitor para iOS/Android.
2. RevenueCat para apps nativos.
3. Comunidade, feed e ranking.

## Regra de priorizacao
Se nao mexe em ativacao, retencao, conversao ou confianca operacional, nao entra antes do necessario.
