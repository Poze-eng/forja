(function attachSupabaseRepository(global) {
  const Forja = global.Forja || (global.Forja = {});

  let client = null;
  let realtimeSub = null;

  function isConfigured() {
    const cfg = global.ForjaConfig?.supabase || {};
    return Boolean(cfg.url && cfg.anonKey && global.supabase);
  }

  function getClient() {
    if (client) return client;
    const cfg = global.ForjaConfig.supabase;
    client = global.supabase.createClient(cfg.url, cfg.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
    return client;
  }

  function profileFromDb(row) {
    if (!row) return null;
    const suggestedName = String(row.email || "").split("@")[0];
    const needsIdentity = !row.onboarding_completed && !row.onboarding_step && !row.sex;
    return {
      id: row.id,
      email: row.email,
      name: needsIdentity && row.full_name === suggestedName ? "" : (row.full_name || ""),
      tier: row.tier || "free",
      photoUrl: row.photo_url || null,
      photoPos: row.photo_pos || "50% 50%",
      xp: row.xp || 0,
      streak: row.streak || 0,
      onboardingCompleted: !!row.onboarding_completed,
      onboardingStep: row.onboarding_step || 0,
      profile: {
        sex: row.sex,
        goal: row.goal,
        goals: Array.isArray(row.goals) ? row.goals : (row.goal ? [row.goal] : []),
        level: row.level,
        experienceTime: row.experience_time || "",
        nutritionFocus: row.nutrition_focus || null,
        nutritionSetupCompleted: Boolean(row.nutrition_setup_completed),
        days: row.days_per_week,
        sessionMins: row.session_mins || null,
        preferredTime: row.preferred_time || "",
        equipment: row.equipment,
        injuries: row.injuries,
        limitations: row.limitations || "",
        sports: Array.isArray(row.sports) ? row.sports : [],
        preferences: row.preferences || "",
        age: row.age,
        heightCm: row.height_cm,
        weightKg: row.weight_kg,
      },
      activePlan: row.active_plan || null,
      createdAt: row.created_at,
      timezone: row.timezone,
      locale: row.locale || "pt-BR",
    };
  }

  function profileToDb(user) {
    return {
      id: user.id,
      email: user.email,
      full_name: user.name,
      tier: user.tier,
      photo_url: user.photoUrl || null,
      photo_pos: user.photoPos || "50% 50%",
      xp: user.xp,
      streak: user.streak,
      onboarding_completed: user.onboardingCompleted,
      onboarding_step: user.onboardingStep,
      sex: user.profile?.sex,
      goal: user.profile?.goal,
      goals: Array.isArray(user.profile?.goals) ? user.profile.goals : (user.profile?.goal ? [user.profile.goal] : []),
      level: user.profile?.level,
      experience_time: user.profile?.experienceTime || null,
      nutrition_focus: user.profile?.nutritionFocus || null,
      nutrition_setup_completed: Boolean(user.profile?.nutritionSetupCompleted),
      days_per_week: user.profile?.days,
      session_mins: Number(user.profile?.sessionMins) || null,
      preferred_time: user.profile?.preferredTime || null,
      equipment: user.profile?.equipment,
      injuries: user.profile?.injuries,
      limitations: user.profile?.limitations || null,
      sports: Array.isArray(user.profile?.sports) ? user.profile.sports : [],
      preferences: user.profile?.preferences || null,
      age: user.profile?.age,
      height_cm: user.profile?.heightCm,
      weight_kg: user.profile?.weightKg,
      active_plan: user.activePlan,
      updated_at: new Date().toISOString(),
      last_active_at: new Date().toISOString(),
    };
  }

  function sessionFromDb(row) {
    return {
      id: row.id,
      userId: row.user_id,
      email: row.email,
      dayName: row.day_name,
      sets: row.sets || [],
      totalVolume: Number(row.total_volume || 0),
      xp: row.xp || 0,
      rpe: row.rpe || null,
      durationSec: row.duration_sec || 0,
      finishedAt: row.finished_at,
    };
  }

  function sessionToDb(session, userId, email) {
    return {
      id: session.id,
      user_id: userId,
      email,
      day_name: session.dayName,
      sets: session.sets,
      total_volume: Forja.workoutEngine.sessionVolume(session),
      xp: session.xp,
      rpe: session.rpe || null,
      duration_sec: session.durationSec || 0,
      finished_at: session.finishedAt,
    };
  }

  async function getBearer() {
    const sb = getClient();
    const { data: { session } } = await sb.auth.getSession();
    if (!session?.access_token) throw new Error("Não autenticado.");
    return session.access_token;
  }

  async function invokeEdge(name, body = {}) {
    const token = await getBearer();
    const res = await fetch(`${global.ForjaConfig.supabase.url}/functions/v1/${name}`, {
      method: "POST",
      headers: {
        apikey: global.ForjaConfig.supabase.anonKey,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    let payload = {};
    try { payload = await res.json(); } catch { payload = {}; }
    if (!res.ok) throw new Error(payload?.message || payload?.error || `Edge Function ${name} falhou.`);
    return payload;
  }

  async function refreshQuotaStatus() {
    const sb = getClient();
    const { data: sessionData, error: sessionError } = await sb.auth.getSession();
    if (sessionError) throw sessionError;
    if (!sessionData.session?.user) {
      Forja.store.set({ quotaStatus: null });
      return null;
    }
    const { data, error } = await sb.rpc("get_quota_status");
    if (error) throw error;
    const status = Array.isArray(data) ? data[0] : data;
    Forja.store.set({ quotaStatus: status || null });
    return status || null;
  }

  async function loadUserData(store, userId, email) {
    const sb = getClient();
    const [profileRes, sessionsRes, feedbackRes] = await Promise.all([
      sb.from("profiles").select("*").eq("id", userId).maybeSingle(),
      sb.from("workout_sessions").select("*").eq("user_id", userId).order("finished_at", { ascending: false }).limit(200),
      sb.from("feedback_entries").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(100),
    ]);

    let userRow = profileRes.data;
    if (!userRow) {
      const newRow = { id: userId, email, tier: "free", xp: 0, streak: 0, onboarding_completed: false };
      const { data, error } = await sb.from("profiles").insert(newRow).select().single();
      if (error) throw error;
      userRow = data;
    }

    const user = profileFromDb(userRow);
    user.email = String(email || user.email || "").trim().toLowerCase();
    const sessions = (sessionsRes.data || []).map(sessionFromDb);
    const feedback = (feedbackRes.data || []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      email,
      score: row.score,
      liked: row.liked,
      blocked: row.blocked,
      createdAt: row.created_at,
    }));

    store.set({ booted: true, currentUserEmail: user.email, users: [user], sessions, feedback, progressLoaded: false });
    try { await refreshQuotaStatus(); } catch (_) {}
    Forja.analytics?.identify?.(user.id, { tier: user.tier, goal: user.profile?.goal, level: user.profile?.level });
  }

  function subscribeRealtime(store, userId) {
    const sb = getClient();
    if (realtimeSub) sb.removeChannel(realtimeSub);
    realtimeSub = sb
      .channel(`forja-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "workout_sessions", filter: `user_id=eq.${userId}` }, (payload) => {
        if (payload.eventType === "INSERT") {
          const session = sessionFromDb(payload.new);
          store.patch((state) => {
            if (!state.sessions.find((item) => item.id === session.id)) state.sessions.unshift(session);
          });
        }
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "profiles", filter: `id=eq.${userId}` }, (payload) => {
        const profile = profileFromDb(payload.new);
        store.patch((state) => {
          const index = state.users.findIndex((item) => item.id === profile.id);
          if (index >= 0) state.users[index] = profile;
        });
      })
      .subscribe();
  }

  async function consumeQuota(kind) {
    const sb = getClient();
    const { data, error } = await sb.rpc("consume_quota", { p_kind: kind });
    if (error) throw error;
    const result = Array.isArray(data) ? data[0] : data;
    if (!result?.allowed) throw new Error(result?.reason || "Limite do plano atingido.");
    try { await refreshQuotaStatus(); } catch (_) {}
    return result;
  }

  const repository = {
    async boot(store) {
      if (!isConfigured()) throw new Error("Supabase não configurado. Preencha config/app-config.js (url + anonKey).");
      const sb = getClient();
      const authParams = new URLSearchParams(
        `${global.location.search || ""}&${String(global.location.hash || "").replace(/^#/, "")}`
      );
      if (authParams.has("error_code") || authParams.has("error_description")) {
        store.set({
          authMode: "recovery-request",
          authMessage: "O link de recuperação expirou ou já foi usado. Solicite um novo link para redefinir a senha.",
        });
        authParams.delete("access_token");
        authParams.delete("refresh_token");
        authParams.delete("code");
        authParams.delete("error");
        authParams.delete("error_code");
        authParams.delete("error_description");
        authParams.delete("type");
        const remainingSearch = new URLSearchParams(global.location.search);
        ["access_token", "refresh_token", "code", "error", "error_code", "error_description", "type"].forEach((key) => remainingSearch.delete(key));
        const safeUrl = `${global.location.pathname}${remainingSearch.toString() ? `?${remainingSearch}` : ""}`;
        global.history.replaceState(null, "", safeUrl);
      }
      sb.auth.onAuthStateChange(async (event, session) => {
        if (event === "PASSWORD_RECOVERY") {
          store.set({ authMode: "recovery-update", authMessage: null });
        }
        if (event === "SIGNED_IN" && session?.user) {
          await loadUserData(store, session.user.id, session.user.email);
          subscribeRealtime(store, session.user.id);
        }
        if (event === "SIGNED_OUT") {
          if (realtimeSub) sb.removeChannel(realtimeSub);
          Forja.analytics?.reset?.();
          store.set({ currentUserEmail: null, users: [], sessions: [], feedback: [], bodyMetrics: [], quotaStatus: null, route: "dashboard", activeWorkoutStartedAt: null, workoutElapsedSec: 0, progressLoaded: false });
        }
      });
      const { data: sessionData } = await sb.auth.getSession();
      if (sessionData.session?.user) {
        await loadUserData(store, sessionData.session.user.id, sessionData.session.user.email);
        subscribeRealtime(store, sessionData.session.user.id);
      } else {
        store.set({ booted: true });
      }
    },

    async signIn({ email, password }) {
      const sb = getClient();
      const normalizedEmail = String(email || "").trim().toLowerCase();
      if (!normalizedEmail) throw new Error("Informe um email válido.");
      const { data, error } = await sb.auth.signInWithPassword({ email: normalizedEmail, password });
      if (error) throw new Error(traduzErro(error.message, "signin"));
      if (data?.session) {
        await loadUserData(Forja.store, data.user.id, data.user.email);
        subscribeRealtime(Forja.store, data.user.id);
      }
      return data;
    },

    async resetPasswordForEmail({ email }) {
      const normalizedEmail = String(email || "").trim().toLowerCase();
      if (!normalizedEmail) throw new Error("Informe o email usado na conta.");
      const { error } = await getClient().auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: new URL("/", global.ForjaConfig.appUrl || global.location.href).toString(),
      });
      if (error) throw new Error(traduzErro(error.message, "recovery"));
    },

    async updatePassword(password) {
      const value = String(password || "");
      if (value.length < 6) throw new Error("A nova senha precisa ter no mínimo 6 caracteres.");
      const { error } = await getClient().auth.updateUser({ password: value });
      if (error) throw new Error(traduzErro(error.message, "recovery"));
    },

    async signUp({ email, password, name }) {
      const sb = getClient();
      const normalizedEmail = String(email || "").trim().toLowerCase();
      if (!normalizedEmail) throw new Error("Informe um email válido.");
      if (String(password || "").length < 6) throw new Error("A senha precisa ter no mínimo 6 caracteres.");
      const { data, error } = await sb.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: { full_name: name?.trim() || "" },
          emailRedirectTo: new URL("/", global.ForjaConfig.appUrl || global.location.href).toString(),
        },
      });
      if (error) throw new Error(traduzErro(error.message, "signup"));
      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        throw new Error("Este email já está vinculado a uma conta. Tente entrar ou recuperar sua senha.");
      }
      if (!data?.user) throw new Error("O serviço não confirmou a criação da conta. Tente novamente.");
      if (data?.session) {
        await loadUserData(Forja.store, data.user.id, data.user.email);
        subscribeRealtime(Forja.store, data.user.id);
      }
      return data;
    },

    async signInOrCreate({ email, password, name }) {
      try {
        return await this.signIn({ email, password });
      } catch (error) {
        if (/conta não encontrada|inválido|invalid/i.test(error.message)) {
          return this.signUp({ email, password, name });
        }
        throw error;
      }
    },

    async signOut() {
      const { error } = await getClient().auth.signOut();
      if (error) throw error;
    },

    async saveUser(user) {
      if (global.ForjaConfig?.supabase?.atomicWorkoutCompletion === true) {
        let keys;
        try {
          keys = Object.keys(global.localStorage);
        } catch (error) {
          console.error("[FORJA workout] Não foi possível consultar confirmações pendentes.", error);
          throw new Error("Não foi possível verificar a finalização pendente neste dispositivo.");
        }
        if (keys.some((key) => key.startsWith(`forja:workout-completion:${user.id}:`))) {
          throw new Error("Confirme o treino pendente antes de alterar o perfil ou o plano neste dispositivo.");
        }
      }
      const sb = getClient();
      const { error } = await sb.from("profiles").update(profileToDb(user)).eq("id", user.id);
      if (error) throw error;
      Forja.store.patch((state) => {
        const index = state.users.findIndex((item) => item.id === user.id);
        if (index >= 0) state.users[index] = { ...user };
      });
      try { await refreshQuotaStatus(); } catch (_) {}
      return user;
    },

    async saveSession(session) {
      await consumeQuota("workout");
      const sb = getClient();
      const user = Forja.store.currentUser();
      const { data, error } = await sb.from("workout_sessions").insert(sessionToDb(session, user.id, user.email)).select().single();
      if (error) throw error;
      const saved = sessionFromDb(data);
      Forja.store.patch((state) => state.sessions.unshift(saved));

      const historyRows = session.sets.map((set) => ({
        user_id: user.id,
        session_id: saved.id,
        exercise_name: set.exercise,
        weight: Number(set.weight || 0),
        reps: Number(set.reps || 0),
        rpe: set.rpe || null,
        performed_at: set.at || new Date().toISOString(),
      }));
      if (historyRows.length) {
        const inserted = await sb.from("exercise_history").insert(historyRows);
        if (inserted.error) throw inserted.error;
      }
      try { await refreshQuotaStatus(); } catch (_) {}
      return saved;
    },

    async completeWorkoutAtomic(pending) {
      const user = Forja.store.currentUser();
      if (!user || user.id !== pending.userId) throw new Error("A conta da finalização pendente não está conectada.");
      const { data, error } = await getClient().rpc("complete_workout_atomic", {
        p_session: sessionToDb(pending.session, user.id, user.email),
        p_expected_plan: pending.expectedPlan,
        p_completed_plan: pending.completedPlan,
        p_streak: pending.streak,
        p_keep_streak: pending.keepStreak,
      });
      if (error) {
        if (error.message?.includes("WORKOUT_PLAN_CHANGED")) {
          throw new Error("O plano mudou em outro dispositivo. Não repita o treino; entre em contato com o suporte para revisar a finalização pendente.");
        }
        throw error;
      }
      if (!data?.session || !data?.profile || data.session.user_id !== user.id ||
          data.profile.id !== user.id || data.session.id !== pending.session.id) {
        throw new Error("Resposta inválida ao confirmar o treino. Tente confirmar novamente.");
      }
      if (Forja.store.currentUser()?.id !== user.id) {
        throw new Error("A conta mudou durante a confirmação. Entre novamente para confirmar o treino.");
      }
      const saved = sessionFromDb(data.session);
      const profile = profileFromDb(data.profile);
      Forja.store.patch((state) => {
        const index = state.users.findIndex((item) => item.id === user.id);
        if (index >= 0) state.users[index] = { ...state.users[index], ...profile };
        state.sessions = [saved, ...state.sessions.filter((item) => item.id !== saved.id)];
      });
      return saved;
    },

    async saveFeedback(entry) {
      const sb = getClient();
      const user = Forja.store.currentUser();
      const { data, error } = await sb.from("feedback_entries").insert({ user_id: user.id, score: entry.score, liked: entry.liked, blocked: entry.blocked }).select().single();
      if (error) throw error;
      const saved = { id: data.id, userId: user.id, email: user.email, score: data.score, liked: data.liked, blocked: data.blocked, createdAt: data.created_at };
      Forja.store.patch((state) => state.feedback.unshift(saved));
      return saved;
    },

    async clearUserData() {
      const sb = getClient();
      await invokeEdge("delete-account");
      if (realtimeSub) {
        await sb.removeChannel(realtimeSub);
        realtimeSub = null;
      }
      const { error } = await sb.auth.signOut({ scope: "local" });
      Forja.store.set({
        currentUserEmail: null,
        users: [],
        sessions: [],
        feedback: [],
        bodyMetrics: [],
        quotaStatus: null,
        route: "dashboard",
        activeWorkoutStartedAt: null,
        workoutElapsedSec: 0,
        progressLoaded: false,
        adminRemoteData: null,
      });
      if (error) {
        throw new Error(`A conta foi excluída, mas não foi possível encerrar a sessão neste dispositivo: ${error.message}`);
      }
      Forja.router?.go?.("dashboard");
      return { success: true };
    },

    async getBodyMetrics() {
      const sb = getClient();
      const user = Forja.store.currentUser();
      const { data, error } = await sb.from("body_metrics").select("*").eq("user_id", user.id).order("measured_at", { ascending: true });
      if (error) throw error;
      const rows = data || [];
      Forja.store.set({ bodyMetrics: rows });
      return rows;
    },

    async addBodyMetric({ weightKg, bodyFatPct, note }) {
      const sb = getClient();
      const user = Forja.store.currentUser();
      const { data, error } = await sb.from("body_metrics").insert({ user_id: user.id, weight_kg: weightKg, body_fat_pct: bodyFatPct, note }).select().single();
      if (error) throw error;
      await this.getBodyMetrics();
      return data;
    },

    async getExerciseHistory(exerciseName, limit = 20) {
      const sb = getClient();
      const user = Forja.store.currentUser();
      if (!exerciseName) return [];
      const { data, error } = await sb.from("exercise_history").select("*").eq("user_id", user.id).eq("exercise_name", exerciseName).order("performed_at", { ascending: false }).limit(limit);
      if (error) throw error;
      return data || [];
    },

    async getQuotaStatus() {
      return refreshQuotaStatus();
    },

    async getAdminDashboard() {
      return invokeEdge("admin-dashboard");
    },

    async manageAdminUser(payload) {
      return invokeEdge("admin-manage-users", payload);
    },

    async insertAnalyticsEvents(rows) {
      const { error } = await getClient().from("analytics_events").insert(rows);
      if (error) throw error;
    },

    async callEdgeFunction(name, body = {}) {
      return invokeEdge(name, body);
    },

    async generateWorkoutPlanWithAI(options = {}) {
      const shouldUseLocalSimulator = global.ForjaConfig.ai?.planGeneratorMode !== "edge_function";
      const user = Forja.store.currentUser();
      if (shouldUseLocalSimulator) {
        if (!(options.initial && global.ForjaConfig.ai?.allowInitialPlanWithoutQuota)) {
          await consumeQuota("ai_generation");
        }
        const plan = Forja.workoutEngine.generatePlan(user.profile || {}, { strategy: "ai_simulator" });
        user.activePlan = plan;
        await this.saveUser(user);
        return { success: true, simulated: true, plan, source: "simulador_local_ia" };
      }
      let result;
      try {
        result = await invokeEdge(global.ForjaConfig.ai?.realPlannerEdgeFunction || "generate-workout", {
          initial: Boolean(options.initial),
        });
      } catch (error) {
        if (
          !global.ForjaConfig.ai?.fallbackToLocalSimulator
          || !/AI_NOT_CONFIGURED|AI_SERVICE_UNAVAILABLE/.test(String(error.message || ""))
        ) {
          throw error;
        }
        console.warn("[FORJA AI] Provedor ainda não configurado; usando o simulador local.", error.message);
        const plan = Forja.workoutEngine.generatePlan(user.profile || {}, { strategy: "ai_simulator" });
        user.activePlan = plan;
        await this.saveUser(user);
        return {
          success: true,
          simulated: true,
          fallbackReason: "AI_NOT_CONFIGURED",
          plan,
          source: "simulador_local_ia",
        };
      }
      if (result?.simulated && !global.ForjaConfig.ai?.fallbackToLocalSimulator) {
        throw new Error("A geração por IA está indisponível no momento.");
      }
      if (result?.simulated) {
        if (!(options.initial && global.ForjaConfig.ai?.allowInitialPlanWithoutQuota)) {
          await consumeQuota("ai_generation");
        }
        const plan = Forja.workoutEngine.generatePlan(user.profile || {}, { strategy: "ai_simulator" });
        user.activePlan = plan;
        await this.saveUser(user);
        return { ...result, plan, source: "simulador_local_ia" };
      }
      user.activePlan = { ...result.plan, source: "openai" };
      await this.saveUser(user);
      return result;
    },

    async createCheckoutSession(planKey) {
      return invokeEdge("create-checkout-session", { planKey });
    },

    async openCustomerPortal() {
      return invokeEdge("create-customer-portal", {});
    },

    async sendWelcomeEmail() {
      return invokeEdge("send-welcome-email", {});
    },
  };

  function traduzErro(message, operation = "signin") {
    const msg = String(message || "");
    if (/invalid login|invalid credentials/i.test(msg)) {
      return operation === "signup"
        ? "Não foi possível criar a conta com esses dados. Se este email já estiver cadastrado, escolha Entrar."
        : "Email ou senha inválidos. Se ainda não tem conta, escolha Criar conta.";
    }
    if (/user already registered|already been registered/i.test(msg)) return "Este email já está cadastrado. Escolha Entrar.";
    if (/email not confirmed/i.test(msg)) return "Confirme seu email pelo link enviado antes de entrar.";
    if (/password.*(at least|minimum|min)/i.test(msg)) return "A senha não atende ao tamanho mínimo exigido.";
    if (/email.*invalid|invalid email/i.test(msg)) return "Confira o endereço de email e tente novamente.";
    if (/email rate limit exceeded|over_email_send_rate_limit/i.test(msg)) {
      return "O limite de envio de emails do Supabase foi atingido. Verifique a caixa de entrada e o spam antes de pedir outro link; o projeto está limitado a 2 emails por hora até configurar SMTP próprio.";
    }
    if (/rate limit|too many requests/i.test(msg)) return "Muitas tentativas. Aguarde alguns minutos antes de tentar novamente.";
    if (/signups not allowed|signup.*disabled/i.test(msg)) return "O cadastro está indisponível neste momento. Tente novamente mais tarde ou contate o suporte.";
    if (operation === "recovery" && /redirect.*(not allowed|allowlist)|redirect_to/i.test(msg)) {
      return "O endereço de retorno da recuperação não está autorizado no Supabase. Contate o suporte.";
    }
    return msg;
  }

  Forja.supabaseRepository = repository;
})(window);
