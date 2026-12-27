/* ============================================================
   FORJA v1.2.2-RC2 — Painel de Perfil (drawer lateral direito)
   ADITIVO: nao remove nem altera a tela "settings" existente —
   ela e renderizada DENTRO do drawer (mesmo view/bind). A rota
   /settings continua funcional para deep links legados.

   Comportamento:
   - Abertura pelo botao ⋯ (topbar desktop + FAB mobile).
   - Desliza da direita para a esquerda, com backdrop.
   - Fecha por: botao ✕, backdrop, tecla ESC.
   - Respeita prefers-reduced-motion (CSS desliga a transicao).
   - Foco vai para o botao de fechar ao abrir (acessibilidade).
   - Ao fechar, nada na tela de fundo e re-renderizado.
   ============================================================ */
(function attachProfileDrawer(global) {
  const Forja = global.Forja || (global.Forja = {});

  let isOpen = false;
  let onKey = null;
  let previousRoute = null;

  function currentUserSafe() {
    try { return Forja.store.currentUser(); } catch (_) { return null; }
  }

  function open(section, focusTarget) {
    const user = currentUserSafe();
    if (!user) return;
    if (isOpen) {
      if (section === "settings") {
        document.querySelector("#s-tab-settings")?.click();
        if (focusTarget) document.querySelector(`#s-${focusTarget}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
      } else {
        close();
      }
      return;
    }

    // Sincroniza a rota logica (mantem compatibilidade com fluxos que
    // dependem de state.route === "settings", ex.: router.go("settings")).
    // NAO dispara re-render da tela de fundo: mutacao direta + hash.
    previousRoute = Forja.store.state.route === "settings" ? "dashboard" : Forja.store.state.route;
    if (Forja.store.state.route !== "settings") {
      Forja.store.state.route = "settings";
      try { global.history.pushState(null, "", "#/settings"); } catch (_) {}
    }

    const host = document.createElement("div");
    host.className = "profile-drawer";
    host.setAttribute("role", "dialog");
    host.setAttribute("aria-modal", "true");
    host.setAttribute("aria-label", "Perfil e configuracoes");
    host.innerHTML = `
      <div class="profile-drawer-backdrop" data-pd-close></div>
      <aside class="profile-drawer-panel">
        <header class="profile-drawer-head">
          <div>
            <p class="t-eyebrow">Perfil</p>
            <h2 class="t-h2">Minha conta</h2>
          </div>
          <button class="btn ghost compact" data-pd-close aria-label="Fechar painel de perfil">✕</button>
        </header>
        <div class="profile-drawer-body" data-pd-body></div>
      </aside>
    `;
    document.body.appendChild(host);

    // Renderiza a tela de Conta existente DENTRO do drawer (reuso total).
    const body = host.querySelector("[data-pd-body]");
    try {
      body.innerHTML = Forja.screens.settings.view(user);
      Forja.screens.settings.bind(user, body);
    } catch (e) {
      console.error("[FORJA profile drawer render]", e);
      body.innerHTML = `<p class="t-body t-muted" style="padding:16px">Nao foi possivel carregar o perfil agora.</p>`;
    }
    if (section === "settings") {
      requestAnimationFrame(() => {
        host.querySelector("#s-tab-settings")?.click();
        if (focusTarget) host.querySelector(`#s-${focusTarget}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
      });
    }

    // Acoes de fechamento
    host.querySelectorAll("[data-pd-close]").forEach((el) =>
      el.addEventListener("click", close)
    );
    onKey = (ev) => { if (ev.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);

    // Anima entrada (proximo frame) e move o foco
    requestAnimationFrame(() => host.classList.add("open"));
    isOpen = true;
    document.body.classList.add("pd-locked"); // trava scroll do fundo
    try { host.querySelector(".profile-drawer-head [data-pd-close]")?.focus(); } catch (_) {}

    // Se o usuario navegar para "settings" pela hash (deep link), abre o drawer
    // em vez da rota cheia — tratado em onHashChange abaixo.
  }

  function close(options = {}) {
    if (!isOpen) return;
    const host = document.querySelector(".profile-drawer");
    if (host) {
      host.classList.remove("open");
      setTimeout(() => host.remove(), 240);
    }
    document.removeEventListener("keydown", onKey);
    document.body.classList.remove("pd-locked");
    isOpen = false;

    // Restaura a rota anterior SEM re-render destrutivo: se o hash atual
    // e #/settings e havia uma rota anterior, volta para ela.
    const st = Forja.store.state;
    const target = previousRoute || "dashboard";
    previousRoute = null;
    if (!options.preserveRoute && st.route === "settings") {
      st.route = target;
      try { global.history.pushState(null, "", "#/" + target); } catch (_) {}
      try { Forja.ui?.refreshCurrentRoute?.(); } catch (_) {}
    }
  }

  function refresh() {
    const host = document.querySelector(".profile-drawer");
    const body = host?.querySelector("[data-pd-body]");
    const user = currentUserSafe();
    if (!isOpen || !host || !body || !user) return;
    const selected = host.querySelector("[data-settings-tab].is-active")?.dataset.settingsTab || "profile";
    const openSections = new Set(Array.from(body.querySelectorAll(".language-options")).flatMap((section, index) => section.open ? [index] : []));
    const personalizationOpen = !!body.querySelector("#s-personalization-options")?.open;
    body.innerHTML = Forja.screens.settings.view(user);
    Forja.screens.settings.bind(user, body);
    if (selected === "settings") host.querySelector("#s-tab-settings")?.click();
    body.querySelectorAll(".language-options").forEach((section, index) => {
      if (openSections.has(index)) section.open = true;
    });
    const personalization = body.querySelector("#s-personalization-options");
    if (personalization) personalization.open = personalizationOpen;
  }

  // Deep link: se alguem colar/abrir #/settings diretamente, mostramos o
  // drawer sobre o dashboard em vez de quebrar a experiencia.
  function interceptSettingsHash() {
    global.addEventListener("hashchange", () => {
      const h = (global.location.hash || "").replace(/^#\/?/, "").split("?")[0];
      if (h === "settings" && !isOpen) open();
      else if (h !== "settings" && isOpen) close({ preserveRoute: true });
    });
  }

  interceptSettingsHash();
  Forja.profileDrawer = { open, close, refresh, isOpen: () => isOpen };
})(window);
