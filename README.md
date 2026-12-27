# FORJA - LANÇAMENTO 2027

> Veja sua evolução acontecer.

**Nome desta versão de trabalho:** FORJA - LANÇAMENTO 2027
**Base técnica:** 1.2.2-RC2.14, com correção de onboarding do commit `cdb45e0`.
**Produção:** em 27/12/2026, os principais arquivos da base corrigida foram conferidos em `https://fitforja.netlify.app`. A organização e o novo nome de lançamento são alterações locais até o próximo deploy.

O nome identifica a entrega, não significa que o lançamento comercial esteja aprovado. Cadastro confirmado, painel administrativo, pagamentos, emails e funcionamento em aparelhos reais ainda precisam de QA autenticado. Notificações locais não são push.

> 👉 **Novo por aqui? Leia primeiro o [`COMECE_AQUI.md`](COMECE_AQUI.md)** — o manual-mestre com as 7 fases para colocar o app no ar.

---

## ⚡ Quick start

```bash
# Servir local (porta 8080; mantenha o terminal aberto)
npm run serve

# Abrir no navegador
# http://127.0.0.1:8080/?mode=local
```

O `config/app-config.js` atual seleciona Supabase. Para testar o simulador local, abra a URL acima. O servidor local atende somente neste computador; pressione `Ctrl+C` para encerrá-lo. A versão pública não exibe mensagens de ambiente ou localhost.

---

## 📦 Estrutura

```
forja/
├── index.html                  # Entry point PWA
├── config/
│   └── app-config.js           # Toda configuração (URL, chaves, planos, tiers, feature flags)
├── src/
│   ├── main.js                 # Bootstrap
│   ├── core/                   # utils · store · analytics
│   ├── data/                   # local-repository + supabase-repository + catálogo wger
│   ├── domain/                 # workout-engine · progress-engine · gamification
│   ├── ui/
│   │   ├── render.js           # Orquestrador shell + render rotas (V1.2.0: mobile premium + PTR)
│   │   ├── router.js           # Hash router
│   │   ├── styles.css          # Design system base V4
│   │   ├── styles-v1.2.0.css   # Overhaul mobile-first V1.2.0
│   │   ├── components/         # ui-kit (pill, statCard, ring, etc.)
│   │   ├── screens/            # auth, onboarding, dashboard, workout, calendar, library, progress, history, billing, settings, admin
│   │   └── personal/           # Painel do personal trainer (?app=personal)
│   └── i18n/                   # pt-BR / en-US / es-ES
├── supabase/
│   ├── migrations/             # 001 initial · 002 pro schema · 003 quota RPCs · 004 perfil/plano (RC2)
│   └── functions/              # generate-workout, stripe-webhook, etc.
├── public/
│   ├── icons/                  # PWA icons
│   └── manifest.webmanifest
├── service-worker.js
├── capacitor.config.json
├── COMECE_AQUI.md              # ⭐ Manual-mestre: por onde começar (ler primeiro)
└── docs/                       # Documentação consolidada
    ├── OPERACAO/               # Deploy, painel admin, manual do dono, QA
    ├── CRESCIMENTO/            # GTM, lançamento, afiliados, beta, negociação
    ├── TECNICO/                # Stripe, IA, exercícios, mídias e relatórios históricos
    └── _arquivo/               # Histórico de versões (consulta opcional)
```

---

## 📚 Documentação essencial

| Documento | Quando ler |
|-----------|-----------|
| `COMECE_AQUI.md` | **Primeiro.** Mapa completo e as 7 fases até o ar |
| `docs/OPERACAO/DEPLOY_E_PUBLICACAO.md` | Subir o app (Netlify + Supabase + Stripe) |
| `docs/OPERACAO/PAINEL_ADMIN.md` | Como acessar e usar o painel `#/admin` |
| `docs/OPERACAO/MANUAL_DO_DONO.md` | Como operar o produto como dono |
| `docs/OPERACAO/QA_CHECKLIST.md` | Validar antes de cada deploy |
| `docs/OPERACAO/ESTADO_ATUAL.md` | Estado confirmado e bloqueios para beta |
| `docs/CRESCIMENTO/AFILIADOS.md` | Programa de afiliados (documento único) |
| `docs/CRESCIMENTO/GTM.md` + `LAUNCH_PLAN.md` | Estratégia de aquisição e lançamento |
| `docs/CRESCIMENTO/PLANO_30_DIAS_BETA.md` | Roteiro do beta fechado |
| `docs/TECNICO/STRIPE_SETUP.md` | Configuração de billing |
| `docs/TECNICO/AI_ARCHITECTURE.md` | Onde a IA atua, custos, fallbacks |
| `docs/TECNICO/RELATORIO_RC2.5.md` | Relatório histórico da RC2.5 |
| `docs/TECNICO/RELATORIO_RC2.5.1.md` | Correção de identidade, diagnóstico da conta Samara e limite de email |
| `docs/TECNICO/RELATORIO_RC2.5.2.md` | Correção do retorno local nos links de confirmação de conta |
| `docs/TECNICO/RELATORIO_RC2.6.md` | Tema, UX do drawer, painel admin, planos, IA e notificações |
| `docs/TECNICO/RELATORIO_RC2.7.md` | Cadastro, paginação, logout, ajustes de perfil e configuração pendente |
| `docs/TECNICO/EXERCISES.md` + `EXERCISE_MEDIA.md` | Exercícios e mídias |
| `docs/CRESCIMENTO/ROADMAP.md` | O que vem nas próximas releases |
| `CHANGELOG.md` | O que mudou em cada release |
| `docs/_arquivo/` | Histórico de versões (não precisa ler) |

---

## 🎯 Base funcional (preservada desde a RC2.5)

### Bugs corrigidos
- Bug 01: medidas corporais atualizam instantaneamente
- Bug 02: cálculo de % de treino agora é por série (não por exercício inteiro)

### Mobile-first premium
- Topbar limpa no mobile (sem logo/plano/sair fixos)
- Pull-to-refresh nativo estilo iOS/Android
- Bottom nav com áreas ≥ 44px, safe-area iOS, ícones maiores

### Telas redesenhadas
- Dashboard V2: próximo treino protagonista + heatmap GitHub-style
- Biblioteca V2: filtros múltiplos + experiência + estrutura muscular detalhada
- Onboarding V2: 8 etapas com percepção de IA
- Conta V2: foto de perfil + edição inline
- Planos: apresentação premium mobile
- Admin: Funil + Carteira + Live View

### Funcionalidades novas
- Cooldown de treino (< 12h: avisa, zera XP/streak)
- Auto-pause de treino aberto (após 3h)
- 1 medida corporal por semana
- Indicador de confiança do 1RM
- Upload de foto de perfil

---

## 🚀 Próximos passos

1. **QA completo:** rode `docs/OPERACAO/QA_CHECKLIST.md`
2. **Beta fechado:** 30 usuários por 2 semanas
3. **Soft launch:** validar Stripe em modo teste, recrutar afiliados
4. **Lançamento público:** App Store + Play Store via Capacitor (V1.4.0), após beta aprovado

---

## 🛠️ Stack

- **Frontend:** Vanilla JS modular (zero build step)
- **Charts:** Chart.js 4.4
- **PWA:** Service Worker + Web App Manifest
- **Native:** Capacitor 7 (iOS + Android)
- **Backend:** Supabase (Postgres + Auth + Realtime + Edge Functions)
- **Billing:** Stripe
- **Analytics:** PostHog (opcional)
- **IA:** OpenAI via Edge Function (opcional, com fallback local)

---

## 📄 Licença

Privada. Todos os direitos reservados.

---

**FORJA Engineering** · forja.app
