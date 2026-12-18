# FORJA Roadmap

**Em produção:** 1.2.2-RC2.13 (15/10/2026), publicada em `https://fitforja.netlify.app` (deploy `6ad12b56a962f014f878e9b6`). Permanecem pendentes validações autenticadas de conta/foto e IA, configuração da chave OpenAI, administração, checkout/webhook, persistência nutricional com conta de QA, email transacional e QA em dispositivos.

### V1.2.2-RC2.14 — em preparação (não publicar)
- Biblioteca: seletor inferior responsivo de músculos com avatar vetorial original, seleção de foco e filtro; funcionalidades de foco personalizadas ficam atrás da assinatura.
- Treino: avatar muscular contextual, fluxo sequencial com um único exercício pulável e timer de descanso circular com controles acessíveis.
- Conclusão: foto opcional, título/legenda editáveis, duração e horário no card compartilhável; foto de perfil com zoom e prévia circular.
- Conquistas passam a criar notificações locais; abrir o sininho marca avisos como lidos.
- Endurecimento Admin: exigir email confirmado na configuração Auth, nos endpoints privilegiados e nos entitlements do banco (migration 011).
- Bloqueio de release: ainda faltam configurar confirmação/SMTP e aplicar/publicar alterações no Supabase; testar signup confirmado e acesso Admin com QA; validar os fluxos visuais e regressões.
- Nenhum deploy realizado. Nenhum arquivo ou pasta foi apagado/movido sem prova de que está sem uso e fora de escopo.

### V1.2.2-RC2.13 — publicada
- Persistência de foto do perfil e fluxo de exclusão da conta corrigidos; confirmação autenticada com conta de QA ainda pendente.
- Painel Admin: abas horizontais com teclado e sem recarregamento global a cada troca; QA em viewport móvel ainda pendente.
- Conclusão do treino pode criar um card com foto e métricas para compartilhar/baixar no dispositivo; sem upload de foto ou feed social no servidor.
- Edge Function de IA implantada; migrations 009 (orçamento/quota) e 010 (proteção do tier) aplicadas e registradas.
- Sem `OPENAI_API_KEY` nos secrets: o app usa o simulador local até configuração manual pelo responsável; não divulgar IA generativa ativa antes de validar uma geração controlada.
- Frontend publicado em `https://fitforja.netlify.app` (deploy `6ad12b56a962f014f878e9b6`); versão, Service Worker, CSS, telas, scripts e assets principais responderam HTTP 200.
- Smoke tests locais de onboarding, foto, card de compartilhamento e navegação Admin concluídos; validações autenticadas e em dispositivo real permanecem no checklist de QA.

### V1.2.2-RC2.12 — publicada
- Isenção individual de recursos pagos é independente do papel ADMIN; o usuário isento não ganha acesso administrativo.
- Painel Admin permite conceder/revogar isenção e excluir contas permanentemente; assinatura Stripe é cancelada antes de isentar/excluir, e usuários allowlisted ficam protegidos.
- Primeira visita à Nutrição sugere foco com base no perfil; a escolha é salva por conta e passa a mostrar ações compactas para trocar ou explorar o catálogo completo.
- Perfil e personalização têm seleção de objetivos mais clara e responsiva.
- Migration 008 aplicada e registrada no histórico remoto; Edge Functions publicadas no Supabase.
- Publicada no Netlify em `https://fitforja.netlify.app` (deploy `6ad11322f940f717638c5aff`); versão RC2.12, tela de Nutrição e CSS/Service Worker da versão conferidos em produção.
- Smoke test local da primeira configuração (salvar foco, resumo, alterar foco e explorar catálogo) aprovado com repositório isolado. Testes autenticados de persistência Supabase e ações administrativas com conta de QA permanecem pendentes.

### V1.2.2-RC2.11 — publicada
- Catálogo ampliado de 71 para 150 receitas com o guia complementar de pré e pós-treino.
- Os 71 registros do catálogo original foram padronizados com a coleção nova; macros ausentes na fonte não são estimados e ficam identificados no detalhe.
- Escolha de foco alimentar não prescritiva, com sugestão baseada nos objetivos de treino existentes no perfil e opção para trocar ou explorar toda a coleção.
- Integridade e referências de página conferidas no PDF padronizado (71/71); seleção manual, dados nutricionais ausentes, filtros e QA responsivo passaram localmente.
- Publicada no Netlify Drop em `https://fitforja.netlify.app`; versão RC2.11, catálogo com 150 receitas e 55 assets verificados com HTTP 200 após o deploy.

---

## ✅ Já entregue

### V1.0 — MVP (2025)
- Auth, onboarding, treino, histórico
- localStorage + Supabase opcional
- Geração de plano por IA (simulador local)
- Billing Stripe + planos FREE/PRO/PRO+
- PWA + Capacitor ready

### V1.1.0-beta-ready
- Tela de progresso com Chart.js
- Edge functions (checkout, portal, delete-account)
- Sugestão de carga por IA inline
- Documentação executiva (manual, plano 30 dias, backlog)

### V1.1.1 (4 patches)
- p1: Tela de Treino estabilizada (cronômetro instantâneo, círculo de progresso)
- p2: Calendário + Biblioteca melhorada + Progresso expandido
- p3: Personal Trainer estrutura · Admin painel · Afiliados estrutura · i18n stub

### V1.2.0 Launch Ready (base)
- **Mobile-first premium** (topbar redesenhado, pull-to-refresh)
- **Bugs críticos corrigidos** (medidas, percentual treino)
- **Dashboard V2** (próximo treino protagonista, heatmap, progressão emocional, plano em acordeão)
- **Biblioteca V2** (filtros múltiplos, experiência, estrutura muscular detalhada, mídia preparada)
- **Onboarding V2** (8 etapas com percepção de IA)
- **Conta V2** (foto perfil, edição inline)
- **Planos premium mobile**
- **Cooldown de treino** + auto-pause em 3h
- **1 medida corporal/dia**
- **Admin V2** (Funil, Carteira, Live View)
- **Indicador de confiança 1RM**
- **Documentação completa** (AI_ARCHITECTURE, NOTIFICATIONS, PERSONAL_TRAINER, LAUNCH_PLAN)

### V1.2.2-RC2 — Polimento pré-beta
- Guarda de modo: hosts públicos sempre usam Supabase; simulador local apenas em ambiente local explícito.
- Retorno de checkout com feedback sem conceder tier no frontend.
- Drawer de perfil, feedback de salvamento, rótulos DIA N e resumo executivo de progresso.
- Migration 004 preparada para persistir foto e variante do plano; requer aplicação no Supabase.
- Aguardando validação manual do checkout/webhook, do drawer em dispositivos e do deploy de staging.

### V1.2.2-RC2.1 — QA local e analytics
- Fluxo local validado: cadastro, onboarding, geração de plano, início/registro/finalização do treino e Histórico.
- Eventos de visualização de planos, retorno do checkout e pull-to-refresh conectados.
- Analytics local não envia eventos para serviços remotos; Supabase reutiliza o cliente autenticado e conserva o buffer em falhas.
- Pendentes: configurações externas e testes reais descritos em `COMECE_AQUI.md`.

### V1.2.2-RC2.6–RC2.8 — estabilização e publicação
- Tema claro/escuro com preferência persistida e onboarding redesenhado para mobile.
- Central in-app em `#/notifications`, badge de não lidas e feed local por conta/dispositivo; push com app fechado ainda não implementado.
- Objetivos múltiplos no onboarding e painel administrativo servido por Edge Function protegida.
- RC2.8 publicada; os ajustes locais posteriores à publicação foram incorporados à RC2.9.

### V1.2.2-RC2.9 — publicada em 2026-10-15
- Nutrição substitui Planos na navegação; cards de receitas são prévia visual até o catálogo ser integrado, com acesso comercial pela CTA para Planos.
- Perfil simplificado; configurações manuais reunidas em seletores recolhíveis na engrenagem.
- Plano ADMIN apresenta acesso integral sem cobrança; `007_admin_entitlements.sql` foi aplicada, com allowlist privada inacessível a usuários comuns.
- Corrigido acesso visual do sino mobile; onboarding mantém sexo/experiência como escolha única, múltipla seleção apenas em objetivos e modalidades/histórico, e navegação de ida/volta.
- Botão “Refazer onboarding” fecha o drawer e reinicia o fluxo no primeiro passo.
- Frontend publicado; checkout Stripe aguarda validação autenticada antes da etapa de pagamento.

### V1.2.2-RC2.10 — publicada em 2026-10-15
- Catálogo Nutrição com 71 receitas do PDF autorizado, dividido em pré-treino, pós-treino e dia a dia; busca, filtros por refeição, ingredientes, preparo e macros transcritos quando disponíveis.
- O PDF complementar com mais 79 receitas foi recebido após a RC2.10; integração e validação local registradas na RC2.11.
- Sino redesenhado como painel lateral independente da rota, com fechar ao tocar novamente; drawer de perfil renovado e objetivos/rotina adaptáveis a telas pequenas.
- Publicada em `https://fitforja.netlify.app` pelo Netlify Drop (deploy `6ad0f2df9ef21d1ed5d3ce9f`); assets RC2.10 verificados com HTTP 200.
- Checkout, Supabase, e-mails e pagamentos não foram alterados nem acionados neste deploy.

---

## 🟡 Próximos lançamentos

### V1.3.0 (Q3/2026) — Engagement & Monetização

- [x] **Notificações in-app** + central em `#/notifications` (feed local; push ainda futuro; ver `../TECNICO/NOTIFICATIONS.md`)
- [ ] **Email transacional** — base de boas-vindas publicada; verificar domínio/DNS e chave Resend antes de validar entrega em produção
- [ ] **Weekly recap por email** (domingo 19h)
- [ ] **Tier PERSONAL** no Stripe + schema personal_clients
- [ ] **Convite de aluno por email**
- [ ] **Comentários do personal em treinos**
- [ ] **Chat com personal IA** (PRO+) — usar quota já existente
- [ ] **Sentry** para monitoramento de erros em produção
- [ ] **PostHog** dashboards de funil

### V1.3.x — Refinamentos

- [ ] Heatmap clicável (abre calendário no dia específico)
- [ ] Atalho de teclado pra power users (desktop)
- [x] Modo escuro / claro toggle (RC2.6)
- [ ] Sugestão de deload por fadiga acumulada

### V1.4.0 (Q4/2026) — Mobile nativo

- [ ] **Push notifications iOS** (Capacitor + APNs)
- [ ] **Push notifications Android** (Capacitor + FCM)
- [ ] **Build TestFlight** + Play Console Internal
- [ ] **Submissão App Store + Play Store**
- [ ] **Compartilhamento de planos** entre alunos (personal)
- [ ] **Análise de fadiga** automática (ML simples)

### V1.5.0 (Q1/2027) — Inteligência

- [ ] **Análise de form via vídeo** (vision API OpenAI)
- [ ] **A/B testing de prompts** de IA
- [ ] **Predição de plateau** + sugestão automática
- [ ] **Onboarding adaptativo** (questões dinâmicas baseadas em respostas)

### V2.0 (Q2/2027) — Escala

- [ ] **App nativo separado pro Personal Trainer**
- [ ] **Marketplace de planos** (criadores vendem planos próprios)
- [ ] **Integração wearables** (Apple Health, Google Fit)
- [ ] **Multi-idioma completo** (EN-US e ES-ES no nível PRO)
- [ ] **Modo offline robusto** com sync conflict resolution

---

## 🎯 Metas de usuários

| Marco | Quando | Tier breakdown | Foco |
|-------|--------|----------------|------|
| **100 usuários** | Mês 1-2 | 100% FREE | Beta validação |
| **500 usuários** | Mês 3 | 95% FREE · 5% PRO | Soft launch |
| **1.000 usuários** | Mês 4 | 90% FREE · 9% PRO · 1% PRO+ | Break-even ops |
| **5.000 usuários** | Mês 9 | 70% FREE · 25% PRO · 5% PRO+ | Crescimento |
| **10.000 usuários** | Mês 12 | 65% · 28% · 7% | Maturidade BR |
| **50.000 usuários** | Mês 24 | 60% · 30% · 10% | Categoria líder BR |

---

## 💰 Metas financeiras

| Marco | MRR | ARR | LTV | CAC | LTV/CAC |
|-------|-----|-----|-----|-----|---------|
| 1.000 usuários | R$ 1.500 | R$ 18k | R$ 90 | R$ 18 | 5× |
| 5.000 usuários | R$ 8.500 | R$ 102k | R$ 120 | R$ 15 | 8× |
| 10.000 usuários | R$ 18.000 | R$ 216k | R$ 150 | R$ 12 | 12× |
| 50.000 usuários | R$ 95.000 | R$ 1.140k | R$ 180 | R$ 10 | 18× |

### Métricas de saúde
- **Conversão FREE → PRO:** target 5% mês 3, 10% mês 12
- **Retenção 30d:** target 25% mês 3, 35% mês 12
- **Churn mensal:** < 8% mês 3, < 5% mês 12
- **NPS:** > 30 beta, > 50 mês 12

---

## 📚 Documentação como produto

Cada release entrega documentação atualizada. A documentação é **parte da entrega**, não acessório.

| Documento | Quando atualiza |
|-----------|-----------------|
| `CHANGELOG.md` | Toda release |
| `ROADMAP.md` | Trimestral |
| `MANUAL_DO_DONO.md` | A cada release |
| `QA_CHECKLIST_*.md` | A cada release |
| `AI_ARCHITECTURE.md` | Quando IA muda |
| `NOTIFICATIONS.md` | Quando notif evoluir |
| `PERSONAL_TRAINER_ARCHITECTURE.md` | V1.3.0 (revisão) |
| `LAUNCH_PLAN.md` | Mensal |

---

**Última atualização:** V1.2.2-RC2.1 · outubro/2026
