/**
 * FORJA - Configuração central.
 * Nunca coloque service_role aqui. Apenas anon_key pública do Supabase.
 */
window.ForjaConfig = {
  appName: "FORJA",
  releaseName: "FORJA - LANÇAMENTO 2027",
  appUrl: "https://fitforja.netlify.app",
  build: "1.2.2-RC2.14",
  mode: "supabase", // "supabase" | "local" | "mock"
                     // ATENCAO (RC2): "local" e "mock" ativam o repositorio
                     // localStorage com pagamentos/IA SIMULADOS. Em producao
                     // (appUrl publicado) o app FORCA "supabase" mesmo que esta
                     // chave esteja errada — ver src/main.js (guarda de modo).

  // Lista cliente para exibir o painel admin; não autoriza operações no servidor.
  // Roles e endpoints privilegiados também precisam de validação server-side.
  // RC2 — FIX: corrigido typo "fitfirja" -> "fitforja" (email admin de referencia).
  //           Recomendado: migrar para role="admin" em profiles (ver relatorio RC2).
  admins: ["fitforja.app@gmail.com", "samaranunes2023@icloud.com"],

  // V1.1.1 P9 — i18n
  i18n: { default: "pt-BR", supported: ["pt-BR", "en-US", "es-ES"] },

  // V1.1.1 P8 — Programa de afiliados (estrutura, não ativo)
  affiliates: {
    enabled: false,
    commissionPercent: 65,           // P8 — 65% por aluno ativo (personais)
    cookieDays: 30,
    payoutMinBRL: 100,
  },

  supportEmail: "suporte@forja.app",

  supabase: {
    url: "https://ufhvsreykschoyxdtprg.supabase.co",
    anonKey: "sb_publishable_akaLLUDJ_v0jUmQaNoqdOg_efME-r_W",
    atomicWorkoutCompletion: false, // Ativar somente após aplicar e validar a migration 013 em QA.
  },

  ai: {
    planGeneratorMode: "edge_function",
    fallbackToLocalSimulator: true,
    allowInitialPlanWithoutQuota: true,
    realPlannerEdgeFunction: "generate-workout",
  },

  mobile: {
    strategy: "pwa_capacitor_ready",
    capacitorAppId: "app.forja.mobile",
    capacitorAppName: "FORJA",
    futurePlatforms: ["ios", "android"],
  },

  contentSources: {
    exerciseMedia: "wger_cc",
  },

  billing: {
    provider: "stripe",
    publicKey: "",
    portalUrl: "",
    plans: {
      
pro_monthly: { priceId: "price_1UOkB1Rx7y2xplQDIoIpAzDT", display: "PRO Mensal", amount: "R$ 29,90/mês", tier: "pro", highlight: true, description: "Para quem quer consistência e progressão." },


pro_yearly: { priceId: "price_1UOkBZRx7y2xplQDQrz4sra8", display: "PRO Anual", amount: "R$ 249/ano", tier: "pro", badge: "Economize 30%", description: "Melhor custo anual para retenção." },

pro_plus_monthly: { priceId: "price_1UOkC2Rx7y2xplQDF3XJdX1q", display: "PRO+ Mensal", amount: "R$ 59,90/mês", tier: "pro_plus", description: "Para quem quer histórico ampliado e mais recursos de treino." },

pro_plus_yearly: { priceId: "price_1UOkCRRx7y2xplQDxkzWVDXW", display: "PRO+ Anual", amount: "R$ 499/ano", tier: "pro_plus", badge: "Melhor valor", description: "Mais espaço para evoluir com histórico e recursos ampliados." },

    },
  },

  analytics: {
    debug: false,
    posthog: {
      token: "",
      host: "https://us.i.posthog.com",
    },
  },

  tiers: {
    free: {
      label: "FREE",
      price: "Grátis",
      maxWorkoutsPerWeek: 4,
      aiGenerationsPerWeek: 0,
      aiChatsPerDay: 0,
      historyDays: 30,
      progressiveOverloadAI: false,
      bodyMetrics: true,
      exportData: true,
      perks: ["Plano inicial personalizado", "Até 4 treinos por semana", "Histórico de 30 dias"],
    },
    pro: {
      label: "PRO",
      price: "R$ 29,90/mês",
      maxWorkoutsPerWeek: 999,
      aiGenerationsPerWeek: 2,
      aiChatsPerDay: 20,
      historyDays: 365,
      progressiveOverloadAI: true,
      bodyMetrics: true,
      exportData: true,
      perks: [
        "Treinos ilimitados",
        "Histórico de 1 ano",
        "Métricas corporais e gráficos de progresso",
        "Sugestões de carga pelo histórico",
        "Acesso ampliado à biblioteca de exercícios",
      ],
    },
    pro_plus: {
      label: "PRO+",
      price: "R$ 59,90/mês",
      maxWorkoutsPerWeek: 999,
      aiGenerationsPerWeek: 999,
      aiChatsPerDay: 999,
      historyDays: 36500,
      progressiveOverloadAI: true,
      bodyMetrics: true,
      exportData: true,
      perks: [
        "Tudo do PRO",
        "Histórico de longo prazo",
        "Acesso completo à biblioteca de exercícios",
        "Mais reorganizações de plano",
        "Maior limite de uso para treinos e recursos",
      ],
    },
    admin: {
      label: "ADMIN",
      price: "Isento",
      maxWorkoutsPerWeek: 999,
      aiGenerationsPerWeek: 999,
      aiChatsPerDay: 999,
      historyDays: 36500,
      progressiveOverloadAI: true,
      bodyMetrics: true,
      exportData: true,
      perks: [
        "Todos os benefícios do PRO+",
        "Acesso administrativo",
        "Sem cobrança ou assinatura",
      ],
    },
  },

  features: {
    pwa: true,
    realtimeSync: true,
    notificationsPush: false,           // V1.2.0 — roadmap documentado em docs/NOTIFICATIONS.md
    progressCharts: true,
    billing: true,
    exerciseMedia: true,
    capacitorReady: true,
    // V1.2.0
    pullToRefresh: true,
    multiFilterLibrary: true,
    bodyMetricsDailyLimit: true,
    workoutCooldown: true,              // Opção B: avisa + zera XP/streak
    workoutCooldownHours: 12,
    workoutTimeoutMinutes: 180,         // Auto-pausa em 3h
    profilePhotoUpload: true,
  },
};
