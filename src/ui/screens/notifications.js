(function attachNotificationsScreen(global) {
  const Forja = global.Forja || (global.Forja = {});
  const escapeHtml = Forja.utils.escapeHtml;
  const UI = Forja.uiKit;

  function view(user) {
    const items = Forja.notifications.list(user);
    Forja.notifications.markAllRead(user);
    return `
      <div class="page page-notifications">
        <div class="row-between">
          <div>
            <p class="t-eyebrow">Central de avisos</p>
            <h1 class="t-h1">Notificações</h1>
          </div>
          <button class="btn ghost compact" id="notifications-back" type="button">Voltar</button>
        </div>
        <section class="stack mt-4" aria-live="polite">
          ${items.length ? items.map((item) => `
            <article class="card notification-item">
              <div class="row-between">
                <h2 class="t-h2">${escapeHtml(item.title)}</h2>
                <time class="t-small t-muted">${escapeHtml(new Date(item.createdAt).toLocaleDateString())}</time>
              </div>
              <p class="t-body t-muted mt-2">${escapeHtml(item.body)}</p>
              ${item.achievementCode ? `<button class="btn ghost compact mt-3" type="button" data-notification-achievement="${escapeHtml(item.achievementCode)}">Ver conquista</button>` : ""}
            </article>
          `).join("") : UI.emptyState({
            icon: "🔔",
            title: "Tudo em dia",
            body: "Seus próximos avisos e treinos concluídos aparecerão aqui.",
          })}
        </section>
        <section class="card mt-4">
          <p class="t-eyebrow">Lembretes</p>
          <h2 class="t-h2">Organize seus treinos</h2>
          <p class="t-body t-muted mt-2">Consulte seu calendário para definir os dias e horários que pretende treinar. Alertas do sistema ainda dependem da ativação das permissões no dispositivo.</p>
          <button class="btn primary mt-3" id="notifications-calendar" type="button">Abrir calendário</button>
        </section>
      </div>
    `;
  }

  function bind() {
    document.querySelector("#notifications-back")?.addEventListener("click", () => Forja.router.go("dashboard"));
    document.querySelector("#notifications-calendar")?.addEventListener("click", () => Forja.router.go("calendar"));
    document.querySelectorAll("[data-notification-achievement]").forEach((button) => {
      button.addEventListener("click", () => Forja.notifications.openAchievement(Forja.store.currentUser(), button.dataset.notificationAchievement));
    });
    Forja.notifications.updateBadge(Forja.store.currentUser());
  }

  Forja.screens = Forja.screens || {};
  Forja.screens.notifications = { view, bind };
})(window);
