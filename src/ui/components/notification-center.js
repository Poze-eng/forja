(function attachNotificationCenter(global) {
  const Forja = global.Forja || (global.Forja = {});
  const STORAGE_PREFIX = "forja:notifications:";
  let drawerIsOpen = false;
  const sessionIds = (sessions) => sessions.map((session) => String(session.id || `${session.email}:${session.finishedAt}`));

  function storageKey(email) {
    return `${STORAGE_PREFIX}${String(email || "guest").trim().toLowerCase()}`;
  }

  function load(email) {
    try {
      const stored = JSON.parse(global.localStorage.getItem(storageKey(email)) || "{}");
      return {
        items: Array.isArray(stored.items) ? stored.items : [],
        seenSessions: Array.isArray(stored.seenSessions) ? stored.seenSessions : null,
      };
    } catch (error) {
      console.error("[FORJA notifications] Não foi possível ler notificações locais.", error);
      return { items: [], seenSessions: null };
    }
  }

  function save(email, data) {
    try {
      global.localStorage.setItem(storageKey(email), JSON.stringify(data));
    } catch (error) {
      console.error("[FORJA notifications] Não foi possível salvar notificações locais.", error);
      Forja.utils?.toast?.("Não foi possível salvar o estado das notificações neste dispositivo.", "error");
    }
  }

  function sync(user, sessions = []) {
    if (!user?.email) return;
    const data = load(user.email);
    const currentIds = sessionIds(sessions);
    if (data.seenSessions === null) {
      data.seenSessions = currentIds;
    } else {
      const seen = new Set(data.seenSessions);
      sessions.forEach((session) => {
        const id = String(session.id || `${session.email}:${session.finishedAt}`);
        if (seen.has(id)) return;
        seen.add(id);
        data.items.unshift({
          id: `workout:${id}`,
          title: "Treino concluído",
          body: `${session.dayName || "Sua sessão"} foi registrada no seu histórico.`,
          createdAt: session.finishedAt || new Date().toISOString(),
          read: false,
        });
      });
      data.seenSessions = currentIds;
    }
    if (data.items.length > 50) data.items.length = 50;
    save(user.email, data);
  }

  function unreadCount(user) {
    if (!user?.email) return 0;
    return load(user.email).items.filter((item) => !item.read).length;
  }

  function list(user) {
    if (!user?.email) return [];
    return load(user.email).items.slice().sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  function markAllRead(user) {
    if (!user?.email) return;
    const data = load(user.email);
    let changed = false;
    data.items.forEach((item) => {
      if (!item.read) {
        item.read = true;
        changed = true;
      }
    });
    if (changed) save(user.email, data);
    updateBadge(user);
  }

  function add(user, item) {
    if (!user?.email || !item?.id) return;
    const data = load(user.email);
    if (data.items.some((existing) => existing.id === item.id)) return;
    data.items.unshift({
      id: String(item.id),
      title: String(item.title || "Notificação").slice(0, 100),
      body: String(item.body || "").slice(0, 240),
      createdAt: item.createdAt || new Date().toISOString(),
      read: false,
      ...(item.achievementCode ? { achievementCode: String(item.achievementCode) } : {}),
    });
    if (data.items.length > 50) data.items.length = 50;
    save(user.email, data);
    updateBadge(user);
  }

  function updateBadge(user) {
    const count = unreadCount(user);
    document.querySelectorAll("[data-notification-count]").forEach((badge) => {
      badge.textContent = count > 99 ? "99+" : String(count);
      badge.hidden = count === 0;
    });
    document.querySelectorAll("[data-action-shell='notifications']").forEach((button) => {
      button.setAttribute("aria-label", count ? `Notificações, ${count} não lidas` : "Notificações");
    });
  }

  function formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "Data indisponível" : date.toLocaleDateString();
  }

  function renderItems(user) {
    const items = list(user);
    if (!items.length) {
      return `
        <div class="notification-drawer-empty">
          <span aria-hidden="true">✦</span>
          <h3 class="t-h3">Tudo em dia</h3>
          <p class="t-small t-muted">Seus avisos e treinos concluídos aparecerão aqui.</p>
        </div>
      `;
    }
    const escapeHtml = Forja.utils.escapeHtml;
    return items.map((item) => `
      <article class="notification-drawer-item ${item.read ? "" : "is-unread"}">
        <span class="notification-drawer-item-mark" aria-hidden="true"></span>
        <div class="notification-drawer-item-content">
          <div class="row-between">
            <h3 class="t-h3">${escapeHtml(item.title || "Notificação")}</h3>
            <time class="t-small t-muted">${escapeHtml(formatDate(item.createdAt))}</time>
          </div>
          <p class="t-small t-muted mt-1">${escapeHtml(item.body || "")}</p>
          ${item.achievementCode ? `<button class="btn ghost compact mt-2" type="button" data-notification-achievement="${escapeHtml(item.achievementCode)}">Ver conquista</button>` : ""}
        </div>
      </article>
    `).join("");
  }

  function close() {
    const host = document.querySelector(".notification-drawer");
    if (!host || !drawerIsOpen) return;
    drawerIsOpen = false;
    document.removeEventListener("keydown", handleKeydown);
    host.classList.remove("open");
    document.querySelectorAll("[data-action-shell='notifications']").forEach((button) => {
      button.setAttribute("aria-expanded", "false");
    });
    setTimeout(() => host.remove(), 240);
  }

  function handleKeydown(event) {
    if (event.key === "Escape") close();
  }

  function open(user) {
    if (drawerIsOpen) return;
    const existing = document.querySelector(".notification-drawer");
    existing?.remove();
    markAllRead(user);
    const host = document.createElement("div");
    host.className = "notification-drawer";
    host.setAttribute("role", "dialog");
    host.setAttribute("aria-modal", "true");
    host.setAttribute("aria-label", "Notificações");
    host.innerHTML = `
      <button class="notification-drawer-backdrop" type="button" data-notification-close aria-label="Fechar notificações"></button>
      <aside class="notification-drawer-panel">
        <header class="notification-drawer-head">
          <div>
            <p class="t-eyebrow">Central de avisos</p>
            <h2 class="t-h2">Notificações</h2>
          </div>
          <button class="btn ghost compact icon-btn" type="button" data-notification-close aria-label="Fechar notificações">✕</button>
        </header>
        <div class="notification-drawer-body">
          <section class="notification-drawer-list" aria-live="polite">
            ${renderItems(user)}
          </section>
          <section class="notification-drawer-calendar">
            <p class="t-eyebrow">Lembretes</p>
            <h3 class="t-h3">Deixe seu próximo treino no radar</h3>
            <p class="t-small t-muted mt-1">Consulte seu calendário e organize os dias da sua rotina.</p>
            <button class="btn ghost compact mt-3" type="button" data-notification-calendar>Abrir calendário</button>
          </section>
        </div>
      </aside>
    `;
    document.body.appendChild(host);
    host.querySelectorAll("[data-notification-close]").forEach((button) => {
      button.addEventListener("click", close);
    });
    host.querySelector("[data-notification-calendar]")?.addEventListener("click", () => {
      close();
      Forja.router.go("calendar");
    });
    host.querySelectorAll("[data-notification-achievement]").forEach((button) => {
      button.addEventListener("click", () => {
        if (openAchievement(user, button.dataset.notificationAchievement)) close();
      });
    });
    document.querySelectorAll("[data-action-shell='notifications']").forEach((button) => {
      button.setAttribute("aria-expanded", "true");
    });
    drawerIsOpen = true;
    document.addEventListener("keydown", handleKeydown);
    requestAnimationFrame(() => {
      host.classList.add("open");
      host.querySelector(".notification-drawer-head [data-notification-close]")?.focus();
    });
  }

  function toggle(user) {
    if (drawerIsOpen) close();
    else open(user);
  }

  function openAchievement(user, code) {
    const item = list(user).find((notification) => notification.achievementCode === code);
    if (!item || !Forja.achievementGallery?.openBadge?.(code, item.createdAt)) {
      Forja.utils.toast("Não foi possível abrir esta conquista.", "error");
      return false;
    }
    return true;
  }

  Forja.notifications = { sync, unreadCount, list, markAllRead, add, updateBadge, toggle, close, openAchievement };
})(window);
