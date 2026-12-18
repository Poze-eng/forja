/* FORJA — Tela de Histórico com paginação real */
(function attachHistoryScreen(global) {
  const Forja = global.Forja || (global.Forja = {});
  const { escapeHtml, formatDate } = Forja.utils;
  const UI = Forja.uiKit;
  const PER_PAGE = 12;

  function userSessions(user) {
    return Forja.store.state.sessions
      .filter((s) => s.email === user.email)
      .sort((a, b) => String(b.finishedAt).localeCompare(String(a.finishedAt)));
  }

  function view(user) {
    const all = userSessions(user);
    const page = Math.max(1, Number(Forja.store.state.historyPage || 1));
    const totalPages = Math.max(1, Math.ceil(all.length / PER_PAGE));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * PER_PAGE;
    const slice = all.slice(start, start + PER_PAGE);

    const totalVol = all.reduce((sum, s) => {
      const v = (s.sets || []).reduce((a, st) => a + Number(st.weight || 0) * Number(st.reps || 0), 0);
      return sum + (v > 0 ? v : Number(s.totalVolume || 0));
    }, 0);

    return `
      <div class="page">
        <div class="row-between">
          <div>
            <p class="t-eyebrow">Histórico</p>
            <h1 class="t-h1">Todas as sessões</h1>
            <p class="t-body t-muted">${all.length} treinos · ${formatNum(totalVol)} kg acumulados</p>
          </div>
        </div>

        ${all.length === 0
          ? UI.emptyState({
              icon: "📔",
              title: "Sem treinos ainda",
              body: "Quando você finalizar uma sessão, ela aparece aqui.",
              action: `<button class="btn primary mt-4" id="h-start">Iniciar treino</button>`,
            })
          : `
            <section class="stack mt-5">
              ${slice.map(sessionItem).join("")}
            </section>

            ${totalPages > 1 ? `
              <div class="paginator">
                <button class="btn ghost compact" data-page="${safePage - 1}" ${safePage <= 1 ? "disabled" : ""}>‹ Anterior</button>
                <span class="pill" style="display:inline-flex;align-items:center;">${safePage} / ${totalPages}</span>
                <button class="btn ghost compact" data-page="${safePage + 1}" ${safePage >= totalPages ? "disabled" : ""}>Próxima ›</button>
              </div>` : ""}
          `}
      </div>
    `;
  }

  function sessionItem(s) {
    const d = new Date(s.finishedAt);
    const day = d.toLocaleDateString("pt-BR", { day: "2-digit" });
    const month = d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
    const volume = (s.sets || []).reduce((a, st) => a + Number(st.weight || 0) * Number(st.reps || 0), 0);
    const displayVol = volume > 0 ? volume : Number(s.totalVolume || 0);
    return `
      <article class="history-item">
        <div class="when">
          <strong>${day}</strong>
          <span>${month}</span>
        </div>
        <div class="info">
          <h3>${escapeHtml(s.dayName)}</h3>
          <p class="meta">
            ${s.sets?.length || 0} séries
            ${s.durationSec ? ` · ${Math.round(s.durationSec / 60)} min` : ""}
            · +${s.xp || 0} XP
          </p>
        </div>
        <div class="vol">${formatNum(displayVol)} kg</div>
      </article>
    `;
  }

  function formatNum(v) {
    const n = Number(v) || 0;
    if (n >= 1000) return (n / 1000).toFixed(1) + "k";
    return String(Math.round(n));
  }

  function bind() {
    document.querySelectorAll("[data-page]").forEach((b) => {
      b.addEventListener("click", () => {
        Forja.store.set({ historyPage: Number(b.dataset.page) });
        Forja.ui.refreshCurrentRoute();
      });
    });
    document.querySelector("#h-start")?.addEventListener("click", () => Forja.router.go("workout"));
  }

  Forja.screens = Forja.screens || {};
  Forja.screens.history = { view, bind };
})(window);
