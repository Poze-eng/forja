/* ============================================================
   FORJA — Router (hash-based, preserva estado em reload)
   ============================================================ */
(function attachRouter(global) {
  const Forja = global.Forja || (global.Forja = {});

  // V1.1.1 P2 — adiciona rota "calendar"
  // V1.1.1 P7 — adiciona rota oculta "admin" (não aparece na nav, acessada via hash direto ou botão em Conta)
  const ROUTES = ["dashboard", "workout", "progress", "calendar", "history", "library", "nutrition", "billing", "settings", "notifications", "admin"];

  function currentFromHash() {
    const h = (global.location.hash || "").replace(/^#\/?/, "").split("?")[0];
    return ROUTES.includes(h) ? h : "dashboard";
  }

  function go(route, params = {}) {
    if (!ROUTES.includes(route)) return;
    if (route !== "settings" && Forja.profileDrawer?.isOpen?.()) {
      Forja.profileDrawer.close({ preserveRoute: true });
    }
    // Aplica parâmetros sem disparar render duplo
    if (typeof params.day === "number") {
      Forja.store.state.selectedWorkoutDay = params.day;
    }
    const newHash = `#/${route}`;
    if (global.location.hash !== newHash) {
      global.history.pushState(null, "", newHash);
    }
    Forja.store.set({ route });
  }

  function init() {
    // Sincroniza a rota inicial com o hash
    const initial = currentFromHash();
    Forja.store.state.route = initial;

    global.addEventListener("hashchange", () => {
      const r = currentFromHash();
      if (r !== Forja.store.state.route) {
        Forja.store.set({ route: r });
      }
    });
  }

  Forja.router = { go, init, ROUTES };
})(window);
