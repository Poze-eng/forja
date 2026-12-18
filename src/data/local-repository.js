/* ============================================================
   FORJA — Local Repository (localStorage)
   Modo "local" sem Supabase. Para dev/demo.
   ============================================================ */
(function attachLocalRepository(global) {
  const Forja = global.Forja || (global.Forja = {});
  const { id } = Forja.utils;
  const STORAGE_KEY = "forja_app_state_v4";

  let persistTimer = null;

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function persist(state) {
    // Debounce 200ms pra evitar gravações em rajada
    clearTimeout(persistTimer);
    persistTimer = setTimeout(() => {
      try {
        const snapshot = {
          currentUserEmail: state.currentUserEmail,
          users: state.users,
          sessions: state.sessions,
          feedback: state.feedback,
          bodyMetrics: state.bodyMetrics || [],
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      } catch (e) {
        console.warn("[FORJA] localStorage falhou:", e);
      }
    }, 200);
  }

  function normalizeEmail(email) {
    return String(email || "").trim().toLowerCase();
  }

  function validateCredentials({ email, password }) {
    if (!normalizeEmail(email)) throw new Error("Informe um email válido.");
    const pw = String(password || "");
    if (pw.length < 6) throw new Error("A senha precisa ter no mínimo 6 caracteres.");
  }

  function startOfWeekIso() {
    const now = new Date();
    const local = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const offset = (local.getDay() + 6) % 7;
    local.setDate(local.getDate() - offset);
    return local.toISOString().slice(0, 10);
  }

  function ensureUsage(user) {
    const weekStart = startOfWeekIso();
    if (!user.usage || user.usage.weekStart !== weekStart) {
      user.usage = { weekStart, workoutsUsed: 0, aiGenerationsUsed: 0, aiChatsUsed: 0 };
    }
    return user.usage;
  }

  function tierLimits(tier = "free") {
    const cfg = global.ForjaConfig?.tiers?.[tier] || global.ForjaConfig?.tiers?.free || {};
    return {
      workoutsLimit: cfg.maxWorkoutsPerWeek ?? 4,
      aiGenerationsLimit: cfg.aiGenerationsPerWeek ?? 0,
      aiChatsLimit: cfg.aiChatsPerDay ?? 0,
      tier,
    };
  }

  function effectiveTier(user) {
    const email = String(user?.email || "").trim().toLowerCase();
    const admin = user?.role === "admin" ||
      (global.ForjaConfig?.admins || []).some((allowed) => String(allowed).trim().toLowerCase() === email);
    return admin ? "admin" : String(user?.tier || "free").toLowerCase();
  }

  function quotaStatusFor(user) {
    const usage = ensureUsage(user);
    const tier = effectiveTier(user);
    const limits = tierLimits(tier);
    return {
      tier,
      weekStart: usage.weekStart,
      workoutsUsed: usage.workoutsUsed,
      workoutsLimit: limits.workoutsLimit,
      workoutsRemaining: Math.max(0, limits.workoutsLimit - usage.workoutsUsed),
      aiGenerationsUsed: usage.aiGenerationsUsed,
      aiGenerationsLimit: limits.aiGenerationsLimit,
      aiGenerationsRemaining: Math.max(0, limits.aiGenerationsLimit - usage.aiGenerationsUsed),
      aiChatsUsed: usage.aiChatsUsed,
      aiChatsLimit: limits.aiChatsLimit,
    };
  }

  function exerciseHistoryFromSessions(sessions, email, exerciseName, limit = 20) {
    const rows = [];
    sessions
      .filter((s) => s.email === email)
      .forEach((s) => {
        (s.sets || []).forEach((set) => {
          if (set.exercise === exerciseName) {
            rows.push({
              weight: Number(set.weight || 0),
              reps: Number(set.reps || 0),
              rpe: set.rpe || null,
              estimated_1rm: Forja.progressEngine.estimate1RM(set.weight, set.reps),
              performed_at: set.at || s.finishedAt,
            });
          }
        });
      });
    return rows
      .sort((a, b) => String(b.performed_at).localeCompare(String(a.performed_at)))
      .slice(0, limit);
  }

  function bodyMetricsFor(email) {
    return (Forja.store.state.bodyMetrics || [])
      .filter((m) => m.email === email)
      .sort((a, b) =>
        String(a.measuredAt || a.measured_at).localeCompare(String(b.measuredAt || b.measured_at))
      );
  }

  function buildUser({ email, password, name }) {
    return {
      id: id("user"),
      email,
      password,
      name: name?.trim() || email.split("@")[0],
      tier: "free",
      xp: 0,
      streak: 0,
      onboardingStep: 0,
      onboardingCompleted: false,
      profile: {},
      activePlan: null,
      createdAt: new Date().toISOString(),
      usage: { weekStart: startOfWeekIso(), workoutsUsed: 0, aiGenerationsUsed: 0, aiChatsUsed: 0 },
    };
  }

  async function syncUser(user) {
    ensureUsage(user);
    Forja.store.patch((state) => {
      const i = state.users.findIndex((u) => u.email === user.email);
      if (i >= 0) state.users[i] = user;
      else state.users.push(user);
      state.currentUserEmail = user.email;
      state.quotaStatus = quotaStatusFor(user);
    });
    return user;
  }

  const repository = {
    async boot(store) {
      const saved = load();
      if (saved) {
        // Reset campos voláteis pra evitar lixo de sessão anterior
        store.set({
          ...saved,
          booted: true,
          activeWorkoutStartedAt: null,
          suggestionMap: {},
          quotaStatus: null,
          libraryPage: 1,
          historyPage: 1,
        });
      } else {
        store.set({ booted: true });
      }
      // Inscreve persistência (uma vez só)
      store.subscribe((state) => persist(state));
    },

    async signIn({ email, password }) {
      validateCredentials({ email, password });
      const normalizedEmail = normalizeEmail(email);
      const user = Forja.store.state.users.find((u) => u.email === normalizedEmail);
      if (!user) throw new Error("Conta não encontrada. Crie sua conta.");
      if (user.password !== password) throw new Error("Senha incorreta.");
      return syncUser(user);
    },

    async signUp({ email, password, name }) {
      validateCredentials({ email, password });
      const normalizedEmail = normalizeEmail(email);
      if (Forja.store.state.users.find((u) => u.email === normalizedEmail)) {
        throw new Error("Este email já está cadastrado.");
      }
      const user = buildUser({ email: normalizedEmail, password, name });
      await syncUser(user);
      return { user, session: true };
    },

    async signOut() {
      Forja.analytics?.reset?.();
      Forja.store.set({
        currentUserEmail: null,
        route: "dashboard",
        quotaStatus: null,
        activeWorkoutStartedAt: null,
        suggestionMap: {},
      });
    },

    async resetPasswordForEmail() {
      throw new Error("A recuperação por email exige conexão com o serviço de autenticação. Abra a versão online do FORJA.");
    },

    async saveUser(user) {
      return syncUser(user);
    },

    async saveSession(session) {
      const user = Forja.store.currentUser();
      const usage = ensureUsage(user);
      const tier = effectiveTier(user);
      const limits = tierLimits(tier);
      if (usage.workoutsUsed >= limits.workoutsLimit) {
        throw new Error(`Limite semanal do plano ${tier.toUpperCase()} atingido.`);
      }
      usage.workoutsUsed += 1;
      Forja.store.patch((state) => {
        state.sessions.unshift({ ...session, totalVolume: Forja.workoutEngine.sessionVolume(session) });
        state.quotaStatus = quotaStatusFor(user);
      });
      return session;
    },

    async saveFeedback(entry) {
      Forja.store.patch((state) => state.feedback.unshift(entry));
      return entry;
    },

    async clearUserData(email) {
      Forja.store.patch((state) => {
        state.sessions = state.sessions.filter((s) => s.email !== email);
        state.feedback = state.feedback.filter((f) => f.email !== email);
        state.bodyMetrics = (state.bodyMetrics || []).filter((m) => m.email !== email);
        state.users = state.users.filter((u) => u.email !== email);
        state.currentUserEmail = null;
        state.quotaStatus = null;
        state.route = "dashboard";
      });
      Forja.router?.go?.("dashboard");
      return { success: true };
    },

    async getBodyMetrics() {
      const user = Forja.store.currentUser();
      return user ? bodyMetricsFor(user.email) : [];
    },

    async addBodyMetric({ weightKg, bodyFatPct, note, measurements }) {
      // V1.2.1-beta.1 — Spec: medidas corporais sao SEMANAIS (nao diarias).
      // Mantemos o nome do metodo e o retorno; apenas a regra de bloqueio mudou.
      const user = Forja.store.currentUser();
      const thisWeek = Forja.utils?.weekKey?.() || new Date().toISOString().slice(0, 10);
      const existingInWeek = (Forja.store.state.bodyMetrics || []).find((m) => {
        if (m.email !== user.email) return false;
        const when = String(m.measuredAt || m.measured_at || "");
        if (!when) return false;
        const k = Forja.utils?.weekKey?.(when) || when.slice(0, 10);
        return k === thisWeek;
      });
      if (existingInWeek) {
        throw new Error("Você já registrou uma medida nesta semana. Próxima disponível na semana que vem.");
      }
      const metric = {
        id: id("metric"),
        userId: user.id,
        email: user.email,
        weight_kg: weightKg,
        body_fat_pct: bodyFatPct,
        measurements: measurements || null,
        note,
        measuredAt: new Date().toISOString(),
      };
      // V1.2.0 — BUG 01 FIX: patch (não set) garante notificação aos subscribers.
      // O bodyMetrics agora também é incluído no snapshot global (state.bodyMetrics)
      // e fica imediatamente disponível para a UI reativa.
      Forja.store.patch((state) => {
        state.bodyMetrics = [metric, ...(state.bodyMetrics || [])];
      });
      return metric;
    },

    async getExerciseHistory(exerciseName, limit = 20) {
      const user = Forja.store.currentUser();
      if (!user || !exerciseName) return [];
      return exerciseHistoryFromSessions(Forja.store.state.sessions, user.email, exerciseName, limit);
    },

    async getQuotaStatus() {
      const user = Forja.store.currentUser();
      if (!user) return null;
      const status = quotaStatusFor(user);
      // Mutação direta no state — evita disparar render desnecessário
      Forja.store.state.quotaStatus = status;
      return status;
    },

    async generateWorkoutPlanWithAI(options = {}) {
      const user = Forja.store.currentUser();
      const allowWithoutQuota = !!options.initial && global.ForjaConfig.ai?.allowInitialPlanWithoutQuota;
      const usage = ensureUsage(user);
      const tier = effectiveTier(user);
      const limits = tierLimits(tier);
      if (!allowWithoutQuota && usage.aiGenerationsUsed >= limits.aiGenerationsLimit) {
        throw new Error(`Sem gerações de plano disponíveis no plano ${tier.toUpperCase()}. Faça upgrade.`);
      }
      if (!allowWithoutQuota) usage.aiGenerationsUsed += 1;
      user.activePlan = Forja.workoutEngine.generatePlan(
        { ...user.profile, goal: user.profile.goal || "Hipertrofia" },
        { strategy: "ai_simulator" }
      );
      await syncUser(user);
      return { success: true, plan: user.activePlan, simulated: true, source: "simulador_local_ia" };
    },

    async createCheckoutSession(planKey) {
      // V1.2.1-beta.1 — P0-5: persistir activePlanKey para garantir
      // ISOLAMENTO entre variantes (PRO mensal vs PRO anual). O fluxo Stripe
      // real (Supabase repo / webhook) NAO foi alterado — apenas o
      // simulador local foi enriquecido com este campo adicional.
      const user = Forja.store.currentUser();
      const plan = global.ForjaConfig.billing.plans[planKey];
      if (!plan) throw new Error("Plano inválido.");
      user.tier = plan.tier;
      user.activePlanKey = planKey;             // V1.2.1: novo campo aditivo
      user.planActivatedAt = new Date().toISOString();
      await syncUser(user);
      return { success: true, simulated: true, url: "#billing-simulado", planKey };
    },

    async openCustomerPortal() {
      return { success: true, simulated: true, url: "#portal-simulado" };
    },

    async callEdgeFunction() {
      throw new Error("Edge Functions indisponíveis no modo local.");
    },
  };

  Forja.localRepository = repository;
})(window);
