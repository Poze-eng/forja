/* ============================================================
   FORJA — Orquestrador de UI (render.js)
   V1.2.0 — Mobile-first premium. Topo enxuto, pull-to-refresh,
            nav inferior com áreas ≥ 44px e safe-area iOS.
   Estratégia mantida da V1.1.1:
     - Render do SHELL só quando user/onboarding mudam.
     - Render do CONTEÚDO só quando rota muda.
     - Mudanças finas (timers, dados de form) NÃO disparam render.
   ============================================================ */
(function attachUi(global) {
  const Forja = global.Forja || (global.Forja = {});
  const { escapeHtml } = Forja.utils;

  // Cache do último estado renderizado pra detectar mudanças "macro"
  let lastSnapshot = {
    booted: null,
    userEmail: null,
    onboardingDone: null,
    route: null,
    authMode: null,
    tier: null,
  };

  // Re-render scheduler: debounce com rAF
  let frameId = null;
  let pendingFullRender = false;

  function snapshotOf(state) {
    const user = Forja.store.currentUser();
    return {
      booted: state.booted,
      userEmail: state.currentUserEmail,
      onboardingDone: !!user?.onboardingCompleted,
      route: state.route,
      authMode: state.authMode,
      tier: user?.tier || "free",
      adminTab: state.adminTab,
    };
  }

  function isPersonalApp() {
    const params = new URLSearchParams(global.location.search);
    return params.get("app") === "personal";
  }

  function scheduleRender() {
    if (frameId !== null) return;
    frameId = requestAnimationFrame(() => {
      frameId = null;
      try {
        doRender();
      } catch (e) {
        console.error("[FORJA render error]", e);
        showFatalError(e);
      }
    });
  }

  function doRender() {
    // Painel personal/web — fluxo isolado
    if (isPersonalApp()) {
      Forja.personalPanel?.render();
      return;
    }

    const state = Forja.store.state;
    const root = document.querySelector("#app");
    if (!root) return;

    if (!state.booted) {
      root.innerHTML = Forja.uiKit.loaderPage("Preparando o ambiente...");
      return;
    }

    const user = Forja.store.currentUser();
    if (user) {
      Forja.notifications?.sync(user, Forja.store.state.sessions || []);
      Forja.notifications?.updateBadge(user);
    }
    const snap = snapshotOf(state);
    const prev = lastSnapshot;

    // Estados macro (shell precisa ser reescrito)
    const shellChanged =
      pendingFullRender ||
      prev.booted !== snap.booted ||
      prev.userEmail !== snap.userEmail ||
      prev.onboardingDone !== snap.onboardingDone ||
      prev.authMode !== snap.authMode;

    pendingFullRender = false;

    if (snap.authMode === "recovery-update") {
      if (shellChanged || !document.querySelector("#authForm")) {
        root.innerHTML = Forja.screens.auth.view();
        Forja.screens.auth.bind();
      }
      lastSnapshot = snap;
      return;
    }

    if (!user) {
      if (shellChanged || prev.route !== null) {
        root.innerHTML = Forja.screens.auth.view();
        Forja.screens.auth.bind();
      }
      lastSnapshot = snap;
      return;
    }

    const isAdmin = user.role === "admin" ||
      (global.ForjaConfig?.admins || []).some((email) => String(email).trim().toLowerCase() === String(user.email || "").trim().toLowerCase());
    if (state.route === "admin" && !isAdmin) {
      Forja.router.go("dashboard");
      return;
    }
    const adminRoute = state.route === "admin";
    if (!user.onboardingCompleted && !adminRoute) {
      root.innerHTML = Forja.screens.onboarding.view(user);
      Forja.screens.onboarding.bind(user, root);
      lastSnapshot = snap;
      return;
    }

    // App principal — render do shell (topbar + nav) só se mudou shell
    if (shellChanged || !document.querySelector("[data-shell-root]")) {
      root.innerHTML = appShell(user);
      bindShell(user);
      attachPullToRefresh();
    } else if (prev.tier !== snap.tier) {
      // Apenas tier mudou — não precisa reescrever shell
    }

    // Render do conteúdo da rota — sempre que mudar
    if (prev.route !== snap.route || shellChanged || state.route === "admin") {
      // Cleanup da rota anterior
      if (prev.route && Forja.screens[prev.route]?.cleanup) {
        try { Forja.screens[prev.route].cleanup(); } catch (_) {}
      }
      renderRoute(user);
    }

    // Atualiza nav active
    updateNavActive(snap.route);

    lastSnapshot = snap;
  }

  function renderRoute(user) {
    const outlet = document.querySelector("[data-route-outlet]");
    if (!outlet) return;
    const route = Forja.store.state.route;
    const screen = Forja.screens[route] || Forja.screens.dashboard;
    outlet.innerHTML = screen.view(user);
    try {
      screen.bind?.(user, outlet);
    } catch (e) {
      console.error(`[FORJA bind error: ${route}]`, e);
    }
    // Scroll-to-top em troca de rota (UX nativo)
    try { window.scrollTo({ top: 0, behavior: "instant" }); } catch (_) { window.scrollTo(0, 0); }
  }

  function updateNavActive(route) {
    document.querySelectorAll("[data-nav]").forEach((el) => {
      el.classList.toggle("active", el.dataset.nav === route);
    });
  }

  function refreshNavigationLabels() {
    const labels = new Map(navItems().map(({ route, label }) => [route, label]));
    document.querySelectorAll("[data-nav]").forEach((button) => {
      const label = labels.get(button.dataset.nav);
      if (!label) return;
      const text = button.querySelector(".label");
      if (text) text.textContent = label;
      else button.textContent = label;
      if (button.hasAttribute("aria-label")) button.setAttribute("aria-label", label);
    });
  }

  function showFatalError(error) {
    const root = document.querySelector("#app");
    if (!root) return;
    root.innerHTML = `
      <div class="loader-page" style="text-align:center;padding:0 24px">
        <h1 class="t-h1" style="color:var(--danger)">Algo deu errado</h1>
        <p class="t-body t-muted" style="max-width:480px;margin:0 auto">${escapeHtml(error?.message || "Erro inesperado")}</p>
        <button class="btn primary mt-5" onclick="location.reload()">Recarregar app</button>
      </div>
    `;
  }

  // ---------- SHELL (V1.2.0 — premium mobile-first) ----------
  // No mobile: topo limpo (sem logo/plano/sair fixos). A marca FORJA
  // só aparece em pull-to-refresh (sensação app nativo).
  // No desktop: side-nav lateral mantém marca + plano + logout.
  function appShell(user) {
    const email = String(user.email || "").trim().toLowerCase();
    const isAdmin = user.role === "admin" ||
      (global.ForjaConfig?.admins || []).some((allowed) => String(allowed).trim().toLowerCase() === email);
    const tier = isAdmin ? "ADMIN" : Forja.store.state.quotaStatus?.isExempt ? "ISENTO" : String(user.tier || "free").toUpperCase();
    return `
      <div data-shell-root>
        <!-- Topbar mobile minimalista (apenas reveal em pull-to-refresh) -->
        <div class="topbar-mobile" data-topbar-mobile aria-hidden="true">
          <div class="ptr-indicator" data-ptr-indicator>
            <span class="ptr-logo">FORJA</span>
          </div>
        </div>

        <!-- Topbar desktop (marca + tier + menu de perfil ⋯) -->
        <header class="topbar topbar-desktop">
          <div class="brand-mark">FORJA</div>
          <div class="topbar-actions">
            <span class="pill brand" data-tier-pill>${escapeHtml(tier)}</span>
            <button class="btn ghost compact icon-btn has-notification-count" data-action-shell="notifications" aria-label="Notificações" aria-expanded="false" title="Notificações">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>
              <span data-notification-count hidden></span>
            </button>
            <button class="btn ghost compact icon-btn" data-action-shell="profile" aria-label="Abrir perfil e configurações" title="Perfil e configurações">${ICON.dots}</button>
            <button class="btn ghost compact" data-action-shell="logout" aria-label="Sair">Sair</button>
          </div>
        </header>

        <!-- Sino flutuante mobile; no desktop o sino fica na topbar. -->
        <button class="notification-fab has-notification-count" data-action-shell="notifications" aria-label="Notificações" aria-expanded="false" title="Notificações">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>
          <span data-notification-count hidden></span>
        </button>
        <button class="profile-fab" data-action-shell="profile" aria-label="Abrir perfil e configurações" title="Perfil">${ICON.dots}</button>

        <div class="layout-desktop">
          <nav class="side-nav" aria-label="Navegação principal">
            ${navItems().map(navItem).join("")}
          </nav>

          <div class="shell">
            <div data-route-outlet></div>
          </div>
        </div>

        <nav class="bottom-nav" aria-label="Navegação mobile">
          ${navItemsMobile().map(navItemMobile).join("")}
        </nav>
      </div>
    `;
  }

  // V1.2.1-beta.1 — nav labels via i18n (P1-1).
  // Fallback para PT-BR preservado dentro de Forja.t().
  function tnav(key, fallback) {
    return (Forja.t ? Forja.t("nav." + key, fallback) : fallback);
  }
  // V1.2.2-RC2 — "Conta" sai da navegação principal (desktop e mobile) e
  // passa a ser acessada pelo botão ⋯ no topo, que abre o painel de perfil
  // deslizante (ver profile-drawer.js). A rota /settings continua EXISTINDO
  // no router e o drawer a renderiza — nenhum fluxo antigo é quebrado.
  // "Planos" também sai da nav: é acessado pelo botão "Ver planos" do painel.
  function navItems() {
    return [
      { route: "dashboard", label: tnav("home", "Início") },
      { route: "workout",   label: tnav("workout", "Treino") },
      { route: "calendar",  label: tnav("calendar", "Calendário") },
      { route: "progress",  label: tnav("progress", "Progresso") },
      { route: "history",   label: tnav("history", "Histórico") },
      { route: "library",   label: tnav("library", "Exercícios") },
      { route: "nutrition", label: tnav("nutrition", "Nutrição") },
    ];
  }

  // V1.2.0 — Bottom nav enxuta: 5 itens (calendário acessado via Dashboard "ver mais")
  // Spec: avaliar mover calendário para Dashboard → Ver mais e liberar espaço.
  // Mantemos calendário na nav porque a Spec NÃO ordenou remoção definitiva — apenas avaliação.
  // Calendário no Dashboard via card também (recomendação documentada).
  // Conta/Perfil vive no botão ⋯ do topo. Planos ficam acessíveis pelas CTAs
  // de Nutrição e do resumo de assinatura no perfil.
  function navItemsMobile() {
    return [
      { route: "dashboard", icon: ICON.home,     label: tnav("home", "Início") },
      { route: "workout",   icon: ICON.dumbbell, label: tnav("workout", "Treino") },
      { route: "library",   icon: ICON.book,     label: tnav("library", "Exercícios") },
      { route: "progress",  icon: ICON.chart,    label: tnav("progress", "Progresso") },
      { route: "nutrition", icon: ICON.heart,    label: tnav("nutrition", "Nutrição") },
    ];
  }

  // Ícones SVG inline (24x24, stroke-based, currentColor)
  const ICON = {
    home: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1V9.5z"/></svg>',
    dumbbell: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5h11v11h-11z"/><path d="M3 9v6M21 9v6M9.5 3v18M14.5 3v18"/></svg>',
    chart: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m7 14 4-4 4 4 5-6"/></svg>',
    calendar: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    book: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 4.5v17"/></svg>',
    user: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
    // V1.2.2-RC2 — novos icones
    spark: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9z"/></svg>',
    heart: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8z"/></svg>',
    dots: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>',
  };

  function navItem({ route, label }) {
    return `<button class="nav-item" data-nav="${route}">${escapeHtml(label)}</button>`;
  }

  function navItemMobile({ route, icon, label }) {
    return `<button class="nav-item" data-nav="${route}" aria-label="${escapeHtml(label)}"><span class="icon" aria-hidden="true">${icon}</span><span class="label">${escapeHtml(label)}</span></button>`;
  }


  function bindShell(user) {
    document.querySelectorAll("[data-nav]").forEach((b) => {
      b.addEventListener("click", () => Forja.router.go(b.dataset.nav));
    });
    document.querySelector("[data-action-shell='logout']")?.addEventListener("click", async (event) => {
      const button = event.currentTarget;
      button.disabled = true;
      button.textContent = "Saindo...";
      try {
        Forja.screens.workout?.cleanup?.();
        Forja.screens.progress?.cleanup?.();
        await Forja.repository.signOut();
        Forja.profileDrawer?.close?.();
      } catch (error) {
        console.error("[FORJA logout]", error);
        Forja.utils.toast(error.message || "Não foi possível sair da conta.", "error");
        button.disabled = false;
        button.textContent = "Sair";
      }
    });
    document.querySelectorAll("[data-action-shell='notifications']").forEach((button) => {
      button.addEventListener("click", () => {
        Forja.notifications?.toggle(Forja.store.currentUser());
      });
    });
    Forja.notifications?.updateBadge(user);
    // V1.2.2-RC2 — abertura do painel de perfil (desktop topbar + mobile FAB)
    document.querySelectorAll("[data-action-shell='profile']").forEach((b) => {
      b.addEventListener("click", () => {
        try { Forja.profileDrawer?.open?.(); }
        catch (e) { console.error("[FORJA profile drawer]", e); }
      });
    });
  }

  // ---------- V1.2.0 — Pull-to-refresh premium ----------
  // Comportamento estilo iOS/Android: usuário arrasta para baixo no topo,
  // a logo FORJA aparece revelada. Ao soltar com força suficiente, recarrega
  // dados (sem reload de página).
  function attachPullToRefresh() {
    const bar = document.querySelector("[data-topbar-mobile]");
    if (!bar) return;
    const indicator = bar.querySelector("[data-ptr-indicator]");
    if (!indicator) return;

    let startY = 0;
    let pulling = false;
    let dy = 0;
    const THRESHOLD = 72;
    const MAX = 110;

    function onTouchStart(e) {
      if (window.scrollY > 0) return;
      pulling = true;
      startY = e.touches[0].clientY;
      dy = 0;
    }
    function onTouchMove(e) {
      if (!pulling) return;
      dy = Math.max(0, e.touches[0].clientY - startY);
      if (dy <= 0) return;
      // Resistência elástica
      const visual = Math.min(MAX, dy * 0.55);
      bar.style.transform = `translateY(${visual}px)`;
      bar.style.opacity = String(Math.min(1, visual / THRESHOLD));
      bar.classList.toggle("ptr-ready", visual >= THRESHOLD);
    }
    async function onTouchEnd() {
      if (!pulling) return;
      pulling = false;
      const visual = Math.min(MAX, dy * 0.55);
      if (visual >= THRESHOLD) {
        bar.style.transform = `translateY(${THRESHOLD}px)`;
        bar.classList.add("ptr-loading");
        try {
          // Refresh leve: re-render rota atual + recarrega quota se possível.
          // Não chamamos location.reload() — é UX nativo.
          if (Forja.repository.getQuotaStatus) {
            try { await Forja.repository.getQuotaStatus(); } catch (_) {}
          }
          // V1.2.1-beta.1: blindagem em janelas de SW stale.
          Forja.ui?.refreshCurrentRoute?.();
          Forja.analytics?.events?.pullToRefresh?.();
        } finally {
          setTimeout(() => {
            bar.classList.remove("ptr-loading", "ptr-ready");
            bar.style.transform = "translateY(0)";
            bar.style.opacity = "0";
          }, 420);
        }
      } else {
        bar.classList.remove("ptr-ready");
        bar.style.transform = "translateY(0)";
        bar.style.opacity = "0";
      }
    }

    document.addEventListener("touchstart", onTouchStart, { passive: true });
    document.addEventListener("touchmove", onTouchMove, { passive: true });
    document.addEventListener("touchend", onTouchEnd, { passive: true });
  }

  // ---------- API pública ----------
  function forceFullRender() {
    pendingFullRender = true;
    scheduleRender();
  }

  // V1.1.1 — Re-render APENAS do conteúdo da rota atual, sem tocar no shell.
  function refreshCurrentRoute() {
    if (isPersonalApp()) { Forja.personalPanel?.render(); return; }
    const state = Forja.store.state;
    if (!state.booted) return;
    const user = Forja.store.currentUser();
    if (!user || !user.onboardingCompleted) return;
    const route = state.route;
    if (Forja.screens[route]?.cleanup) {
      try { Forja.screens[route].cleanup(); } catch (_) {}
    }
    renderRoute(user);
  }

  Forja.ui = { render: scheduleRender, forceFullRender, refreshCurrentRoute, refreshNavigationLabels };
})(window);
