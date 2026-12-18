/* FORJA — Tela de Progresso (gráficos detalhados) */
(function attachProgressScreen(global) {
  const Forja = global.Forja || (global.Forja = {});
  const { escapeHtml, toast } = Forja.utils;
  const UI = Forja.uiKit;

  let chartInstances = [];
  let loadInFlight = false;

  function userSessions(user) {
    return Forja.store.state.sessions.filter((s) => s.email === user.email);
  }

  function dedupeNames(user, sessions) {
    const fromPlan = (user.activePlan?.days || []).flatMap((d) => d.exercises.map((e) => e.name));
    const fromHist = sessions.flatMap((s) => (s.sets || []).map((st) => st.exercise).filter(Boolean));
    return [...new Set([...fromPlan, ...fromHist].filter(Boolean))];
  }

  function view(user) {
    const sessions = userSessions(user);
    const names = dedupeNames(user, sessions);
    const selected = Forja.store.state.progressExercise || names[0] || "";
    const tab = Forja.store.state.progressTab || "volume";
    const metrics = (Forja.store.state.bodyMetrics || []).slice().sort((a, b) =>
      String(a.measuredAt || a.measured_at || "").localeCompare(String(b.measuredAt || b.measured_at || ""))
    );
    const latest = metrics[metrics.length - 1];
    // V1.2.1-beta.1 — P0-2/P0-3: blindagem total para evitar tela quebrada
    // caso o engine nao tenha carregado (SW stale, race). Cai em [] silenciosamente.
    let bestLoads = [];
    try {
      if (typeof Forja.progressEngine?.bestLoadByExercise === "function") {
        bestLoads = Forja.progressEngine.bestLoadByExercise(sessions, 5) || [];
      } else {
        console.warn("[FORJA progress] progressEngine.bestLoadByExercise indisponível.");
      }
    } catch (e) {
      console.error("[FORJA progress] erro em bestLoadByExercise:", e);
      bestLoads = [];
    }
    const topLoad = bestLoads[0];

    // V1.2.2-RC2 — Resumo premium no topo (dados 100% reais do store;
    // nada e inventado: se nao ha dado, o item mostra "—" com orientacao).
    // Baseado na pesquisa de categoria (Hevy/Strong/Fitbod/Strava — ver
    // docs/TECNICO/PROGRESS_REDESIGN_RC2.md): resumo executivo primeiro,
    // graficos depois, estados vazios que ensinam o proximo passo.
    const summary = summaryMetrics(sessions, bestLoads);

    // V1.2.0 — Cabeçalhos limpos: removemos eyebrow redundante "Progresso" e título grande.
    // Abas viram a navegação primária: séries, carga/reps e tendências.
    return `
      <div class="page page-progress">
        <div class="prog-header">
          <h1 class="t-h1">Progresso</h1>
          <span class="pill brand">${sessions.length} treinos</span>
        </div>

        <!-- Resumo executivo em sessões, séries e carga registrada -->
        <section class="prog-summary" aria-label="Resumo de evolucao">
          <div class="ps-item is-accent">
            <strong>${summary.weekCount}</strong>
            <span>Treinos na semana</span>
          </div>
          <div class="ps-item">
            <strong>${summary.sets30d}</strong>
            <span>Séries nos últimos 30 dias</span>
          </div>
          <div class="ps-item">
            <strong>${summary.bestLoad}</strong>
            <span>Maior carga registrada</span>
          </div>
        </section>
        ${summary.weekCount === 0 && sessions.length === 0 ? `
          <div class="prog-empty-hint mt-3" role="note">
            <span class="icon">📈</span>
            <span>Seus graficos aparecem aqui assim que voce finalizar o primeiro treino. Comece pela aba Treino.</span>
          </div>` : ""}

        <!-- Abas estilo segmented control -->
        <div class="prog-tabs mt-4" role="tablist" aria-label="Abas de progresso">
          <button class="prog-tab ${tab === "volume" ? "active" : ""}" data-prog-tab="volume" role="tab" aria-selected="${tab === "volume"}">Séries</button>
          <button class="prog-tab ${tab === "strength" ? "active" : ""}" data-prog-tab="strength" role="tab" aria-selected="${tab === "strength"}">Carga & reps</button>
          <button class="prog-tab ${tab === "trends" ? "active" : ""}" data-prog-tab="trends" role="tab" aria-selected="${tab === "trends"}">Tendências</button>
        </div>

        ${tab === "volume" ? viewVolume(sessions) : ""}
        ${tab === "strength" ? viewStrength(names, selected, bestLoads, topLoad) : ""}
        ${tab === "trends" ? viewTrends() : ""}

        <!-- Peso corporal sempre visível (útil em todas as abas) -->
        <section class="grid grid-2 mt-5">
          <article class="card">
            <div class="row-between">
              <h2 class="t-h2">Peso corporal</h2>
              <span class="pill">${latest ? `${latest.weight_kg || latest.weightKg || "—"} kg` : "sem dados"}</span>
            </div>
            <div class="mt-3"><canvas id="ch-weight" height="120"></canvas></div>
          <p class="prog-note">Medicao semanal. Dados reais registrados por voce — nenhum valor e estimado.</p>
          </article>

          <article class="card">
            <h2 class="t-h2">Nova medida corporal</h2>
            <form id="metric-form" class="stack mt-3">
              <label class="field">Peso (kg)
                <input id="metric-weight" type="number" min="0" step="0.1" placeholder="82.4">
              </label>
              <label class="field">Gordura corporal (%)
                <input id="metric-fat" type="number" min="0" step="0.1" placeholder="16.5">
              </label>
              <label class="field">Observação
                <textarea id="metric-note" placeholder="Sono, dieta, hidratação..."></textarea>
              </label>
              <button class="btn primary" type="submit">Salvar medida</button>
            </form>
          </article>
        </section>

        <section class="card mt-5">
          <div class="row-between">
            <h2 class="t-h2">Histórico corporal</h2>
            <span class="pill">${metrics.length}</span>
          </div>
          <div class="stack-2 mt-3" style="max-height:400px;overflow-y:auto">
            ${metrics.length
              ? metrics.slice().reverse().map(metricCard).join("")
              : UI.emptyState({ icon: "⚖️", title: "Sem medidas", body: "Registre a primeira ao lado." })}
          </div>
        </section>
      </div>
    `;
  }

  // ---------- V1.1.1 P4 — Conteúdo por aba ----------
  function viewVolume(sessions) {
    return `
      <section class="card mt-5">
        <div class="row-between">
          <h2 class="t-h2">Séries registradas · 8 semanas</h2>
          <span class="pill">séries</span>
        </div>
        <div class="mt-3"><canvas id="ch-weekly" height="120"></canvas></div>
        <p class="t-small t-muted mt-2">Acompanhe a consistência pelo total de séries. Carga e repetições são analisadas separadamente na aba Carga & reps.</p>
      </section>
    `;
  }

  function viewStrength(names, selected, bestLoads, topLoad) {
    return `
      <section class="grid grid-2 mt-5">
        <article class="card">
          <div class="row-between">
            <h2 class="t-h2">Carga por exercício</h2>
            <select id="progress-exercise">
              ${names.map((n) => `<option ${n === selected ? "selected" : ""}>${escapeHtml(n)}</option>`).join("")}
            </select>
          </div>
          <div class="mt-3"><canvas id="ch-1rm" height="120"></canvas></div>
          <p class="t-small t-muted mt-2">Cada ponto mostra a maior carga registrada no dia; as repetições permanecem como um dado separado.</p>
        </article>
        <article class="card">
          <p class="t-eyebrow">Melhor registro</p>
          ${topLoad ? `
            <h2 class="t-h2">${escapeHtml(topLoad.name)}</h2>
            <div class="hero-metric mt-3"><span>${topLoad.weight} kg</span><span class="unit">${topLoad.reps} reps</span></div>
          ` : `<p class="t-body t-muted mt-2">Registre carga e repetições no treino para acompanhar sua evolução.</p>`}
          ${bestLoads.length > 1 ? `
            <h3 class="t-h3 mt-4">Maiores cargas registradas</h3>
            <div class="stack-2 mt-2">
              ${bestLoads.map((r) => `
                <div class="row-between" style="padding:6px 0;border-bottom:1px solid var(--border)">
                  <span>${escapeHtml(r.name)}</span>
                  <strong class="t-mono">${r.weight} kg · ${r.reps} reps</strong>
                </div>`).join("")}
            </div>
          ` : ""}
        </article>
      </section>
    `;
  }

  function viewTrends() {
    return `
      <section class="grid grid-2 mt-5">
        <article class="card">
          <h2 class="t-h2">Séries por mês · 6 meses</h2>
          <div class="mt-3"><canvas id="ch-monthly" height="120"></canvas></div>
        </article>
        <article class="card">
          <h2 class="t-h2">Séries por ano · 3 anos</h2>
          <div class="mt-3"><canvas id="ch-yearly" height="120"></canvas></div>
        </article>
      </section>
    `;
  }

  // V1.2.2-RC2 — Metricas do resumo. Tudo derivado de dados reais;
  // formato compacto (1.2k) para nao poluir. Sem estimativas fantasiosas.
  function summaryMetrics(sessions, bestLoads) {
    const now = Date.now();
    const weekMs = 7 * 86400000;
    const d30 = 30 * 86400000;
    const weekCount = sessions.filter((s) => now - new Date(s.finishedAt).getTime() <= weekMs).length;
    const sets30 = sessions
      .filter((s) => now - new Date(s.finishedAt).getTime() <= d30)
      .reduce((sum, s) => sum + (s.sets || []).length, 0);
    const best = Array.isArray(bestLoads) && bestLoads[0] ? `${bestLoads[0].weight} kg · ${bestLoads[0].reps} reps` : "—";
    return { weekCount, sets30d: sets30 || "—", bestLoad: best };
  }

  function metricCard(m) {
    const d = m.measuredAt || m.measured_at || new Date().toISOString();
    return `
      <div class="card-sm card flat">
        <div class="row-between">
          <strong>${new Date(d).toLocaleDateString("pt-BR")}</strong>
          <span class="pill brand">${m.weight_kg || m.weightKg || "—"} kg</span>
        </div>
        <div class="row mt-2">
          <span class="pill">Gordura ${(m.body_fat_pct ?? m.bodyFatPct) || "—"}%</span>
          ${m.note ? `<span class="pill info">${escapeHtml(m.note)}</span>` : ""}
        </div>
      </div>
    `;
  }

  function bind(user) {
    // V1.1.1 P4 — chips de abas
    document.querySelectorAll("[data-prog-tab]").forEach((b) => {
      b.addEventListener("click", () => {
        const tab = b.dataset.progTab;
        if (tab === Forja.store.state.progressTab) return;
        Forja.store.state.progressTab = tab;
        Forja.ui.refreshCurrentRoute();
      });
    });

    document.querySelector("#progress-exercise")?.addEventListener("change", async (e) => {
      Forja.store.set({ progressExercise: e.target.value });
      await loadData(user);
      paintCharts(user);
    });

    document.querySelector("#metric-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const w = Number(document.querySelector("#metric-weight")?.value || 0);
      const f = Number(document.querySelector("#metric-fat")?.value || 0);
      if (!w && !f) return toast("Informe peso ou % de gordura.", "error");
      try {
        await Forja.repository.addBodyMetric({
          weightKg: w || null,
          bodyFatPct: f || null,
          note: document.querySelector("#metric-note")?.value.trim() || "",
        });
        toast("Medida salva.", "success");
        // V1.2.0 — BUG 01 FIX: limpa formulário e atualiza UI imediatamente.
        // Como o local-repository agora faz patch (em vez de set silencioso),
        // o store dispara render — mas garantimos atualização explícita aqui também.
        const form = document.querySelector("#metric-form");
        form?.reset();
        // Força recarga local do array bodyMetrics + repaint da rota atual,
        // pra a nova medida aparecer instantaneamente (sem trocar de aba).
        try {
          if (Forja.repository.getBodyMetrics) {
            const fresh = await Forja.repository.getBodyMetrics();
            Forja.store.state.bodyMetrics = fresh;
          }
        } catch (_) {}
        Forja.ui.refreshCurrentRoute();
      } catch (err) {
        toast(err.message, "error");
      }
    });

    loadData(user).then(() => paintCharts(user));
  }

  async function loadData(user) {
    if (loadInFlight) return;
    loadInFlight = true;
    try {
      const names = dedupeNames(user, userSessions(user));
      const selected = Forja.store.state.progressExercise || names[0] || "";
      const [bodyMetrics, exerciseHistory] = await Promise.all([
        Forja.repository.getBodyMetrics ? Forja.repository.getBodyMetrics() : Promise.resolve([]),
        selected ? Forja.repository.getExerciseHistory(selected, 40) : Promise.resolve([]),
      ]);
      // Mutação direta no state, sem disparar render
      Forja.store.state.bodyMetrics = bodyMetrics;
      Forja.store.state.exerciseHistory = exerciseHistory;
      if (!Forja.store.state.progressExercise && selected) Forja.store.state.progressExercise = selected;
    } catch (e) {
      toast(e.message, "error");
    } finally {
      loadInFlight = false;
    }
  }

  function paintCharts(user) {
    cleanup();
    if (!global.Chart) return;
    const sessions = userSessions(user);
    // V1.2.1-beta.1 — guardas defensivos para evitar quebra da tela inteira.
    const safe = (fn, def) => { try { return fn() ?? def; } catch (e) { console.error("[FORJA progress chart]", e); return def; } };
    const weekly  = safe(() => Forja.progressEngine.weeklySetSeries(sessions, 8), []);
    const monthly = safe(() => Forja.progressEngine.monthlySetSeries(sessions, 6), []);
    const yearly  = safe(() => Forja.progressEngine.yearlySetSeries(sessions, 3), []);
    const history = Forja.store.state.exerciseHistory || [];
    const loadSeries = safe(() => Forja.progressEngine.exerciseLoadSeries(history, 12), []);
    const metrics = (Forja.store.state.bodyMetrics || []).slice().sort((a, b) =>
      String(a.measuredAt || a.measured_at || "").localeCompare(String(b.measuredAt || b.measured_at || ""))
    );

    const opts = baseOpts();

    const weeklyCtx = document.querySelector("#ch-weekly");
    if (weeklyCtx) {
      chartInstances.push(new global.Chart(weeklyCtx, {
        type: "bar",
        data: {
          labels: weekly.map((w) => w.label),
          datasets: [{
            label: "Séries",
            data: weekly.map((w) => w.sets),
            backgroundColor: "rgba(255, 107, 26, 0.75)",
            borderRadius: 6,
            borderSkipped: false,
          }],
        },
        options: opts,
      }));
    }

    const rmCtx = document.querySelector("#ch-1rm");
    if (rmCtx) {
      const noData = loadSeries.length === 0;
      chartInstances.push(new global.Chart(rmCtx, {
        type: "line",
        data: {
          labels: noData ? ["—"] : loadSeries.map((r) => r.date),
          datasets: [{
            label: "Maior carga do dia (kg)",
            data: noData ? [null] : loadSeries.map((r) => r.weight),
            borderColor: "#3b82f6",
            backgroundColor: "rgba(59, 130, 246, 0.12)",
            tension: 0.3,
            fill: true,
            pointBackgroundColor: "#3b82f6",
          }],
        },
        options: {
          ...opts,
          plugins: {
            ...opts.plugins,
            title: {
              display: noData,
              text: "Sem registros de carga e reps",
              color: "#a1a1aa",
            },
          },
        },
      }));
    }

    // V1.1.1 P4 — Tendência mensal
    const mCtx = document.querySelector("#ch-monthly");
    if (mCtx) {
      chartInstances.push(new global.Chart(mCtx, {
        type: "bar",
        data: {
          labels: monthly.map((m) => m.label),
          datasets: [{
            label: "Séries",
            data: monthly.map((m) => m.sets),
            backgroundColor: "rgba(59, 130, 246, 0.75)",
            borderRadius: 6,
            borderSkipped: false,
          }],
        },
        options: opts,
      }));
    }

    // V1.1.1 P4 — Tendência anual
    const yCtx = document.querySelector("#ch-yearly");
    if (yCtx) {
      chartInstances.push(new global.Chart(yCtx, {
        type: "bar",
        data: {
          labels: yearly.map((y) => y.label),
          datasets: [{
            label: "Séries",
            data: yearly.map((y) => y.sets),
            backgroundColor: "rgba(168, 85, 247, 0.75)",
            borderRadius: 6,
            borderSkipped: false,
          }],
        },
        options: opts,
      }));
    }

    const wCtx = document.querySelector("#ch-weight");
    if (wCtx) {
      chartInstances.push(new global.Chart(wCtx, {
        type: "line",
        data: {
          labels: metrics.map((m) => new Date(m.measuredAt || m.measured_at).toLocaleDateString("pt-BR")),
          datasets: [{
            label: "Peso (kg)",
            data: metrics.map((m) => Number(m.weight_kg || m.weightKg || 0) || null),
            borderColor: "#22c55e",
            backgroundColor: "rgba(34, 197, 94, 0.12)",
            tension: 0.3,
            fill: true,
            spanGaps: false,
            pointBackgroundColor: "#22c55e",
          }],
        },
        options: opts,
      }));
    }
  }

  function baseOpts() {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { backgroundColor: "#18181c", borderColor: "#35353d", borderWidth: 1 },
      },
      scales: {
        x: {
          ticks: { color: "#6b6b73", font: { size: 11 } },
          grid: { color: "rgba(255,255,255,0.04)" },
        },
        y: {
          ticks: { color: "#6b6b73", font: { size: 11 } },
          grid: { color: "rgba(255,255,255,0.04)" },
        },
      },
    };
  }

  function cleanup() {
    chartInstances.forEach((c) => { try { c.destroy(); } catch (_) {} });
    chartInstances = [];
  }

  Forja.screens = Forja.screens || {};
  Forja.screens.progress = { view, bind, cleanup };
})(window);
