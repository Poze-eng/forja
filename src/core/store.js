/* ============================================================
   FORJA — Store reativo (sem loops, com subscribe único e shallow-equal)
   ============================================================ */
(function attachStore(global) {
  const Forja = global.Forja || (global.Forja = {});

  const initialState = {
    booted: false,
    currentUserEmail: null,
    route: "dashboard",
    authMode: "signin",
    authMessage: null,

    // UI / sessão
    selectedWorkoutDay: 0,
    activeWorkoutStartedAt: null,
    activeWorkoutPausedAt: null,
    activeWorkoutPausedMs: 0,
    activeWorkoutNextAutoPauseSec: 10800,
    suggestionMap: {},

    // Dados
    users: [],
    sessions: [],
    feedback: [],
    bodyMetrics: [],
    exerciseHistory: [],
    quotaStatus: null,

    // Telas
    progressExercise: "",
    progressTab: "volume",         // V1.1.1 P4 — aba ativa em Progresso (volume|strength|trends)
    libraryQuery: "",
    libraryGroup: "all",
    libraryGroupsMulti: new Set(),  // V1.2.0 — filtros múltiplos por grupo
    libraryLevelsMulti: new Set(),  // V1.2.0 — filtros múltiplos por experiência
    libraryFiltersOpen: false,      // V1.2.0 — acordão de filtros
    libraryPage: 1,
    libraryDetailId: null,         // V1.1.1 P3 — exercício aberto no modal de detalhes
    historyPage: 1,
    billingBusy: false,
    aiBusy: false,
    calendarYm: null,              // V1.1.1 P2 — mês ativo no calendário, formato YYYY-MM (null => hoje)
    adminTab: "overview",          // V1.1.1 P7 — aba ativa no painel admin (overview|users|finance|ai)
    personalTab: "students",       // V1.1.1 P6 — aba ativa no painel personal (students|plans|comments)
  };

  function shallowEqual(a, b) {
    if (a === b) return true;
    if (!a || !b) return false;
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    for (const k of ka) if (a[k] !== b[k]) return false;
    return true;
  }

  const store = {
    state: structuredClone(initialState),
    _listeners: new Set(),
    _notifying: false,

    set(partial) {
      if (!partial) return;
      // Detecta se algo realmente mudou (shallow)
      let changed = false;
      for (const key of Object.keys(partial)) {
        if (this.state[key] !== partial[key]) {
          changed = true;
          break;
        }
      }
      if (!changed) return;
      this.state = { ...this.state, ...partial };
      this._notify();
    },

    patch(mutator) {
      mutator(this.state);
      this._notify();
    },

    reset() {
      this.state = structuredClone(initialState);
      this._notify();
    },

    subscribe(listener) {
      this._listeners.add(listener);
      return () => this._listeners.delete(listener);
    },

    _notify() {
      if (this._notifying) return; // previne re-entrância
      this._notifying = true;
      try {
        this._listeners.forEach((listener) => {
          try { listener(this.state); } catch (e) { console.error("[store listener error]", e); }
        });
      } finally {
        this._notifying = false;
      }
    },

    currentUser() {
      const email = String(this.state.currentUserEmail || "").trim().toLowerCase();
      return this.state.users.find((user) =>
        String(user.email || "").trim().toLowerCase() === email
      ) || null;
    },
  };

  Forja.store = store;
})(window);
