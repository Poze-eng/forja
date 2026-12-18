/* ============================================================
   FORJA — Dashboard V2 (Premium, V1.2.0)
   Próximo treino é o protagonista da tela.
   Recuperação fundida com próximo treino (jornada).
   Plano ativo como acordeão.
   Heatmap inspirado em GitHub/Strava/Duolingo (8 semanas).
   Progressão emocional ("+12% últimos 30d" / "Nível 2 · 72%").
   Toda a lógica e dados preservados.
   ============================================================ */
(function attachDashboardScreen(global) {
  const Forja = global.Forja || (global.Forja = {});
  const { escapeHtml } = Forja.utils;
  const UI = Forja.uiKit;

  function userSessions(user) {
    return Forja.store.state.sessions.filter((s) => s.email === user.email);
  }

  function formatNum(n) {
    const v = Number(n) || 0;
    if (v >= 10000) return (v / 1000).toFixed(1) + "k";
    if (v >= 1000) return Math.round(v / 100) / 10 + "k";
    return String(Math.round(v));
  }

  function nextTrainingDay(user) {
    if (!user.activePlan?.days?.length) return null;
    const sessions = userSessions(user);
    const recent = sessions.slice(0, 3).map((s) => s.dayName);
    const includedDays = Forja.workoutEngine.includedPlanDayCount(user);
    const availableDays = user.activePlan.days.slice(0, includedDays);
    return (
      availableDays.find((d) => !recent.includes(d.name)) ||
      availableDays[0] ||
      user.activePlan.days[0]
    );
  }

  function recoveryEstimate(sessions) {
    if (!sessions.length) return { pct: 100, label: "Pronto", color: "good" };
    const last = sessions[0];
    const hoursSince = (Date.now() - new Date(last.finishedAt).getTime()) / 3600000;
    const pct = Math.max(20, Math.min(100, Math.round((hoursSince / 48) * 100)));
    const label = pct >= 90 ? "Pronto" : pct >= 60 ? "Recuperando" : "Cansado";
    const color = pct >= 90 ? "good" : pct >= 60 ? "warn" : "danger";
    return { pct, label, color, hoursSince };
  }

  function streakCalc(sessions) {
    return Forja.gamification.calculateStreak(sessions.map((s) => s.finishedAt));
  }

  function thirtyDayDelta(sessions) {
    const now = Date.now();
    const day = 86400000;
    const last30 = sessions.filter((s) => now - new Date(s.finishedAt).getTime() <= 30 * day);
    const prev30 = sessions.filter((s) => {
      const t = now - new Date(s.finishedAt).getTime();
      return t > 30 * day && t <= 60 * day;
    });
    const setCount = (arr) => arr.reduce((sum, s) => sum + (s.sets || []).length, 0);
    const cur = setCount(last30);
    const prev = setCount(prev30);
    if (prev <= 0) {
      return { pct: null, label: last30.length ? "Construindo base" : "Começando", positive: true };
    }
    const pct = Math.round(((cur - prev) / prev) * 100);
    return { pct, label: `${pct >= 0 ? "+" : ""}${pct}%`, positive: pct >= 0 };
  }

  function view(user) {
    const sessions = userSessions(user);
    const last = sessions[0];
    const weeklySeries = Forja.progressEngine.weeklySetSeries(sessions, 8);
    const thisWeek = weeklySeries[weeklySeries.length - 1] || { sets: 0, sessions: 0 };
    const streak = streakCalc(sessions);
    const xp = Number(user.xp || 0);
    const { level, xpInLevel, xpToNext, progressPct } = Forja.gamification.levelFromXp(xp);
    const recovery = recoveryEstimate(sessions);
    const next = nextTrainingDay(user);
    const greeting = greetingText(user);
    const monthlyDelta = thirtyDayDelta(sessions);

    // V1.2.1-beta.1 — frase motivacional aleatoria (Spec V1.2.1).
    const locale = Forja.i18n?.getLocale?.() || "pt-BR";
    const quote = Forja.motivationalQuotes?.random?.(locale) || "";

    return `
      <div class="page page-dashboard">

        <!-- HERO V2 — Saudação enxuta + streak -->
        <section class="hero-card hero-v2">
          <div class="hero-v2-top">
            <div>
              <p class="t-eyebrow">${greeting.eyebrow}</p>
              <h1 class="t-h1 hero-greeting">${escapeHtml(greeting.title)}</h1>
              ${quote ? `<p class="daily-quote">${escapeHtml(quote)}</p>` : ""}
            </div>
            ${streak >= 1 ? `
              <div class="streak-chip" aria-label="${streak} dias de streak">
                <span class="flame">🔥</span>
                <strong>${streak}</strong>
                <span class="unit">${streak === 1 ? "dia" : "dias"}</span>
              </div>
            ` : ""}
          </div>
        </section>

        <!-- V1.2.1-beta.1 — Spec: "Sua evolução" promovida ao TOPO
             (logo apos a saudação). Mantemos o componente exato. -->
        <section class="dashboard-evolution-top">
          ${progressionCard(monthlyDelta, level, progressPct, xpInLevel, xpToNext)}
        </section>

        ${weeklyMetricReminder(user)}

        <!-- PROTAGONISTA: Próximo treino + recuperação fundidos (V1.2.0) -->
        ${nextWorkoutHero(next, recovery, last)}

        <!-- Heatmap de consistência (inspiração GitHub/Strava/Duolingo) -->
        ${consistencyHeatmap(sessions)}

        <!-- V1.2.1-beta.1 — Ultimo treino agora ocupa linha inteira em
             layout COMPACTO (Spec: "redesenhar para ocupar menos espaco vertical"). -->
        <section class="mt-5">
          ${lastSessionCardWrap(last)}
        </section>

        <!-- Plano ativo (acordeão) — V1.2.1: dias concluidos hoje em verde -->
        ${planAccordionCard(user, sessions)}

        <!-- Conquistas + atalho calendário compacto -->
        <section class="grid grid-2 mt-5">
          ${badgesSection(user, sessions)}
          ${calendarShortcutCard(sessions)}
        </section>

      </div>
    `;
  }

  // ---------- PROTAGONISTA: próximo treino + recuperação ----------
  function nextWorkoutHero(next, recovery, last) {
    if (!next) {
      return `
        <section class="card next-hero next-hero-empty mt-5">
          ${UI.emptyState({
            icon: "💪",
            title: "Sem plano ativo",
            body: "Vá em Conta e gere seu primeiro plano personalizado.",
            action: `<button class="btn primary mt-3" data-action="goto-settings">Gerar meu plano</button>`,
          })}
        </section>
      `;
    }
    const exCount = next.exercises.length;
    const dur = estimatedDuration(next);
    const focusLine = (next.focus || []).join(" · ");

    return `
      <section class="next-hero mt-5" data-action="start-workout" role="button" tabindex="0" aria-label="Iniciar próximo treino">
        <div class="next-hero-bg" aria-hidden="true"></div>
        <div class="next-hero-content">
          <div class="next-hero-meta">
            <p class="t-eyebrow">Próximo treino</p>
            <span class="recovery-chip recovery-${recovery.color}">
              <span class="dot"></span>${escapeHtml(recovery.label)} · ${recovery.pct}%
            </span>
          </div>

          <h2 class="next-hero-title">${escapeHtml(next.name.replace(/^Treino\s+/, ""))}</h2>
          <p class="next-hero-focus">${escapeHtml(focusLine || "Sessão completa")}</p>

          <div class="next-hero-stats">
            <div><strong>${exCount}</strong><span>Exercícios</span></div>
            <div><strong>~${dur}</strong><span>Minutos</span></div>
            <div><strong>${last ? formatRelative(last.finishedAt) : "1º treino"}</strong><span>Último</span></div>
          </div>

          <div class="next-hero-cta">
            <!-- V1.2.1-beta.1 — Spec: CTA "Iniciar treino" com visual premium. -->
            <button class="btn primary large full btn-start-premium" data-action="start-workout">
              ▶ Começar treino
            </button>
          </div>
        </div>
      </section>
    `;
  }

  // ---------- HEATMAP estilo GitHub/Strava ----------
  function consistencyHeatmap(sessions) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const weeks = 8;
    const totalDays = weeks * 7;
    const start = new Date(today);
    start.setDate(start.getDate() - (totalDays - 1));

    // Mapeia séries registradas por dia
    const byDay = new Map();
    sessions.forEach((s) => {
      const d = new Date(s.finishedAt);
      const key = d.toISOString().slice(0, 10);
      byDay.set(key, (byDay.get(key) || 0) + (s.sets || []).length);
    });

    // Encontra o máximo para escala
    const max = Math.max(1, ...Array.from(byDay.values()));

    // Gera grade de 8 semanas (colunas) x 7 dias (linhas)
    const cells = [];
    for (let i = 0; i < totalDays; i += 1) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      const v = byDay.get(key) || 0;
      const lvl = v <= 0 ? 0 : v < max * 0.25 ? 1 : v < max * 0.5 ? 2 : v < max * 0.8 ? 3 : 4;
      const isToday = d.toDateString() === today.toDateString();
      cells.push({ key, lvl, v, date: d, isToday });
    }
    // Reorganiza por semana (colunas)
    const grid = [];
    for (let w = 0; w < weeks; w += 1) {
      const col = cells.slice(w * 7, w * 7 + 7);
      grid.push(col);
    }

    const totalDaysTrained = Array.from(byDay.keys()).filter((k) => {
      const t = new Date(k + "T00:00:00").getTime();
      return t >= start.getTime();
    }).length;

    return `
      <section class="card heatmap-card mt-5">
        <div class="row-between">
          <div>
            <p class="t-eyebrow">Consistência</p>
            <h2 class="t-h2">Últimas 8 semanas</h2>
          </div>
          <span class="pill brand">${totalDaysTrained} dias treinados</span>
        </div>

        <div class="heatmap mt-4" role="img" aria-label="Heatmap de consistência de treinos">
          ${grid.map((col, ci) => `
            <div class="heatmap-col">
              ${col.map((c) => `<span class="heatmap-cell lvl-${c.lvl} ${c.isToday ? "is-today" : ""}" title="${c.key} — ${Math.round(c.v)} kg"></span>`).join("")}
            </div>
          `).join("")}
        </div>

        <div class="heatmap-legend mt-3">
          <span class="t-small t-muted">Menos</span>
          ${[0,1,2,3,4].map((l) => `<span class="heatmap-cell lvl-${l}"></span>`).join("")}
          <span class="t-small t-muted">Mais</span>
        </div>
      </section>
    `;
  }

  // ---------- Progressão emocional ----------
  function progressionCard(delta, level, progressPct, xpInLevel, xpToNext) {
    return `
      <article class="card progression-card">
        <p class="t-eyebrow">Sua evolução</p>
        ${delta.pct !== null ? `
          <div class="progression-metric">
            <span class="big ${delta.positive ? "up" : "down"}">${escapeHtml(delta.label)}</span>
            <span class="unit">de séries nos últimos 30 dias</span>
          </div>
        ` : `
          <div class="progression-metric">
            <span class="big neutral">${escapeHtml(delta.label)}</span>
            <span class="unit">registre séries para ver tendência</span>
          </div>
        `}

        <div class="row-between mt-4">
          <div>
            <strong class="t-h3 t-mono">Nível ${level}</strong>
            <p class="t-small t-muted">${xpInLevel} / ${xpToNext} XP</p>
          </div>
          <span class="pill brand">${progressPct}%</span>
        </div>
        ${UI.progressBar(progressPct)}
      </article>
    `;
  }

  // V1.2.1-beta.1 — Card compacto, dados preservados em chips numa unica linha.
  // V1.2.1-beta.1 — Lembrete amigavel semanal de medidas corporais.
  // Mostra se NAO houver medida na semana atual. Usuario pode ignorar.
  // A pendencia fica "registrada" implicitamente pela ausencia da medida
  // (proprio sistema detecta na proxima abertura).
  function weeklyMetricReminder(user) {
    const metrics = Forja.store.state.bodyMetrics || [];
    const wk = Forja.utils?.weekKey?.();
    if (!wk) return "";
    const hasThisWeek = metrics.some((m) => {
      if (m.email && m.email !== user.email) return false;
      const when = m.measuredAt || m.measured_at;
      if (!when) return false;
      return Forja.utils.weekKey(when) === wk;
    });
    if (hasThisWeek) return "";
    // V1.2.2-RC1 — reframe semanal: "Check-in Corporal Semanal".
    return `
      <div class="metric-reminder mt-3" data-metric-reminder>
        <span class="reminder-icon">⚖️</span>
        <span><strong>Check-in Corporal Semanal</strong> · pode registrar agora ou ignorar.</span>
        <span class="reminder-actions">
          <button class="btn ghost compact" data-action="goto-progress" type="button">Registrar</button>
          <button class="btn ghost compact" data-action="dismiss-metric-reminder" type="button" aria-label="Ignorar">✕</button>
        </span>
      </div>
    `;
  }

  function lastSessionCardWrap(last) {
    // V1.2.2-RC1: card inteiro clicavel abre modal com detalhes do ultimo treino.
    return `
      <article class="card ${last ? "lsc-host" : ""}" ${last ? `data-action="open-last-session" data-last-id="${escapeHtml(String(last.id || ""))}" role="button" tabindex="0" aria-label="Detalhes do ultimo treino"` : ""}>
        <p class="t-eyebrow">Último treino</p>
        ${last ? lastSessionCardCompact(last) : UI.emptyState({ icon: "⏱", title: "Sem histórico", body: "Finalize um treino para ver aqui." })}
      </article>
    `;
  }

  // Variante compacta: titulo + relativo + carga/reps, series e XP.
  // botao secundario. Mesma informacao, menos altura vertical.
  function lastSessionCardCompact(s) {
    const bestSet = (s.sets || []).reduce((best, set) => {
      const weight = Number(set.weight) || 0;
      const reps = Number(set.reps) || 0;
      return weight > (Number(best?.weight) || 0) ? { weight, reps } : best;
    }, null);
    // V1.2.2-RC1: CTA agora indica que abrirá detalhes (em modal). O card todo é clicável.
    return `
      <div class="last-session-compact">
        <div class="lsc-title">
          <h3>${escapeHtml(s.dayName || "Treino")}</h3>
          <span class="lsc-when">· ${formatRelative(s.finishedAt)}</span>
        </div>
        ${bestSet ? `<span class="lsc-chip brand">${bestSet.reps} × ${formatNum(bestSet.weight)} kg</span>` : ""}
        <span class="lsc-chip">${s.sets?.length || 0} séries</span>
        <span class="lsc-chip">+${s.xp || 0} XP</span>
        <span class="btn ghost compact lsc-cta" aria-hidden="true">Ver detalhes ›</span>
      </div>
    `;
  }

  // ---------- Plano ativo (acordeão) ----------
  // V1.2.1-beta.1 — dias concluidos HOJE recebem destaque visual verde.
  // Nao altera o engine de treino: apenas leitura de sessoes do dia atual.
  function planAccordionCard(user, sessions) {
    const plan = user.activePlan;
    if (!plan?.days?.length) {
      return `
        <section class="card mt-5">
          <p class="t-eyebrow">Plano ativo</p>
          ${UI.emptyState({ icon: "📋", title: "Nenhum plano ativo", body: "Gere seu primeiro plano em Conta." })}
        </section>
      `;
    }
    const todayKey = new Date().toISOString().slice(0, 10);
    const weekStart = new Date();
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
    const thisWeekSessions = (sessions || []).filter((session) => new Date(session.finishedAt) >= weekStart);
    const includedDays = Forja.workoutEngine.includedPlanDayCount(user);
    const dayProgress = plan.days.slice(0, includedDays).map((day) => {
      const plannedSets = (day.exercises || []).reduce((sum, exercise) => sum + (Number(exercise.sets) || 0), 0);
      const bestCompletion = thisWeekSessions
        .filter((session) => session.dayName === day.name)
        .reduce((best, session) => {
          const completion = plannedSets > 0
            ? Math.min(100, Math.round(((session.sets || []).length / plannedSets) * 100))
            : 100;
          return Math.max(best, completion);
        }, 0);
      return { name: day.name, completion: bestCompletion };
    });
    const completedDays = dayProgress.filter((day) => day.completion === 100).length;
    const planPct = Math.round(dayProgress.reduce((sum, day) => sum + day.completion, 0) / Math.max(1, dayProgress.length));
    const doneNamesToday = new Set(
      (sessions || [])
        .filter((s) => String(s.finishedAt || "").slice(0, 10) === todayKey)
        .filter((session) => {
          const planDay = plan.days.find((day) => day.name === session.dayName);
          const plannedSets = (planDay?.exercises || []).reduce((sum, exercise) => sum + (Number(exercise.sets) || 0), 0);
          return plannedSets === 0 || (session.sets || []).length >= plannedSets;
        })
        .map((s) => s.dayName)
    );
    return `
      <section class="card plan-accordion mt-5">
        <details data-plan-accordion>
          <summary>
            <div>
              <p class="t-eyebrow">Plano ativo</p>
              <h2 class="t-h2">${escapeHtml(plan.name)}</h2>
              <p class="t-small t-muted mt-1">${includedDays} treinos incluídos por semana · ${escapeHtml(plan.source === "openai" ? "Personalizado por IA" : "Gerado pelo motor")}</p>
              <p class="t-small mt-2">${completedDays} de ${dayProgress.length} treinos completos nesta semana · ${planPct}% das séries previstas</p>
              ${includedDays < plan.days.length ? `<p class="t-small t-muted mt-1">Mais ${plan.days.length - includedDays} ${plan.days.length - includedDays === 1 ? "dia disponível" : "dias disponíveis"} em planos superiores.</p>` : ""}
              ${UI.progressBar(planPct)}
            </div>
            <span class="acc-chevron" aria-hidden="true">⌄</span>
          </summary>
          <div class="plan-days mt-3">
            ${plan.days.map((d, i) => {
              if (Forja.workoutEngine.isPlanDayLocked(user, i)) {
                return `
                  <div class="plan-day-row is-plan-locked" aria-label="Treino adicional disponível em planos superiores">
                    <span class="day-letter">${["A","B","C","D","E","F"][i] || (i+1)}</span>
                    <div class="day-info plan-day-blurred" aria-hidden="true">
                      <strong>${escapeHtml(d.name.replace(/^Treino\s+/, ""))}</strong>
                      <p class="t-small">${escapeHtml((d.focus || []).join(" · "))}</p>
                    </div>
                    <span class="pill">PRO</span>
                    <button class="btn ghost compact" data-action="goto-billing" type="button">Ver planos</button>
                  </div>`;
              }
              const doneToday = doneNamesToday.has(d.name);
              return `
              <button class="plan-day-row ${doneToday ? "is-done-today" : ""}" data-day-index="${i}">
                <span class="day-letter">${["A","B","C","D","E","F"][i] || (i+1)}</span>
                <div class="day-info">
                  <strong>${escapeHtml(d.name.replace(/^Treino\s+/, ""))}</strong>
                  <p class="t-small t-muted">${escapeHtml((d.focus || []).join(" · "))}</p>
                </div>
                <span class="pill">${d.exercises.length} ex.</span>
                ${doneToday ? `<span class="day-done-check" title="Concluído hoje" aria-label="Concluído hoje">✓</span>` : ""}
              </button>
            `;
            }).join("")}
          </div>
        </details>
      </section>
    `;
  }

  // ---------- Atalho calendário ----------
  // V1.2.1-beta.1 — P0-4 FIX: troca <span> aninhados por <div> (block por
  // default). Com isto, se o CSS .mw-cell/.mw-wd/.mw-num NAO carregar
  // (cache SW stale, fetch falho), a UI ainda renderiza letra + numero
  // em linhas separadas — nunca mais "Q3Q4S5S6D7S8T9".
  function calendarShortcutCard(sessions) {
    const today = new Date();
    const cells = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
      const has = sessions.some((s) => {
        const ds = new Date(s.finishedAt);
        return `${ds.getFullYear()}-${String(ds.getMonth() + 1).padStart(2,"0")}-${String(ds.getDate()).padStart(2,"0")}` === key;
      });
      const wd = ["D","S","T","Q","Q","S","S"][d.getDay()];
      const cls = has ? "is-green" : "is-mute";
      cells.push(
        `<div class="mw-cell ${cls}" aria-label="${key}">` +
          `<div class="mw-wd" style="display:block">${wd}</div>` +
          `<div class="mw-num" style="display:block">${d.getDate()}</div>` +
        `</div>`
      );
    }
    // V1.2.2-RC1: removido pill "Ver mais" (card inteiro ja e clicavel).
    return `
      <article class="card tappable" data-action="goto-calendar" role="button" tabindex="0" aria-label="Abrir calendario">
        <div class="row-between">
          <div>
            <p class="t-eyebrow">Calendário</p>
            <h2 class="t-h2">Últimos 7 dias</h2>
            <p class="t-small t-muted mt-1">Toque para ver o mês inteiro e suas anotações.</p>
          </div>
        </div>
        <div class="mini-week mt-3" style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px">${cells.join("")}</div>
      </article>
    `;
  }

  function greetingText(user) {
    const h = new Date().getHours();
    const greeting = h < 5 ? "Boa noite" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
    const first = (user.name || "atleta").split(" ")[0];
    return {
      eyebrow: "Bem-vindo de volta",
      title: `${greeting}, ${first}.`,
    };
  }

  function lastSessionCard(s) {
    const bestSet = (s.sets || []).reduce((best, set) => {
      const weight = Number(set.weight) || 0;
      const reps = Number(set.reps) || 0;
      return weight > (Number(best?.weight) || 0) ? { weight, reps } : best;
    }, null);
    return `
      <div class="mt-2">
        <h3 class="t-h3">${escapeHtml(s.dayName)}</h3>
        <p class="t-small t-muted">${formatRelative(s.finishedAt)}</p>
        <div class="grid grid-3 mt-3">
          <div class="text-center">
            <strong class="t-mono" style="font-size:20px">${bestSet ? `${formatNum(bestSet.weight)} kg` : "—"}</strong>
            <p class="t-small t-muted">${bestSet ? `${bestSet.reps} reps · maior carga` : "carga registrada"}</p>
          </div>
          <div class="text-center">
            <strong class="t-mono" style="font-size:20px">${s.sets?.length || 0}</strong>
            <p class="t-small t-muted">séries</p>
          </div>
          <div class="text-center">
            <strong class="t-mono" style="font-size:20px">+${s.xp || 0}</strong>
            <p class="t-small t-muted">XP</p>
          </div>
        </div>
        <button class="btn ghost full mt-3 compact" data-action="goto-history">Ver histórico</button>
      </div>
    `;
  }

  function badgesSection(user, sessions) {
    const g = Forja.gamification.evaluateBadges({ user, sessions });
    if (!g.unlocked.length) {
      return `
        <article class="card">
          <p class="t-eyebrow">Conquistas</p>
          ${UI.emptyState({ icon: "🏆", title: "Comece a desbloquear", body: "Finalize o primeiro treino." })}
        </article>
      `;
    }
    return `
      <article class="card">
        <div class="row-between">
          <div>
            <p class="t-eyebrow">Conquistas</p>
            <h2 class="t-h2">${g.unlocked.length} desbloqueada${g.unlocked.length === 1 ? "" : "s"}</h2>
          </div>
        </div>
        <div class="row mt-3">
          ${g.unlocked.slice(0, 6).map((b) => `<span class="pill brand" title="${escapeHtml(b.desc)}">🏆 ${escapeHtml(b.title)}</span>`).join("")}
        </div>
      </article>
    `;
  }

  // V1.2.2-RC1 — Modal de detalhes do ultimo treino (reuso de Forja.modal).
  function openLastSessionModal(session) {
    if (!session) return;
    const fmt = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(session.finishedAt));
    const dur = session.durationSec ? `${Math.round(session.durationSec / 60)} min` : "—";
    // Agrupa sets por exercicio (usando exerciseId/name).
    const groups = new Map();
    (session.sets || []).forEach((st) => {
      const key = st.exerciseId || st.exerciseName || "-";
      if (!groups.has(key)) groups.set(key, { name: st.exerciseName || st.name || key, sets: [] });
      groups.get(key).sets.push(st);
    });
    const exerciseRows = groups.size > 0
      ? Array.from(groups.values()).map((grp) => `
          <div class="lt-ex-row">
            <strong>${escapeHtml(grp.name)}</strong>
            <div class="lt-ex-sets">
              ${grp.sets.map((s, i) => `<span class="set-chip">S${i + 1} · ${escapeHtml(String(s.reps || 0))} × ${escapeHtml(String(s.weight || 0))} kg${s.rpe ? ` · RPE ${escapeHtml(String(s.rpe))}` : ""}</span>`).join("")}
            </div>
          </div>
        `).join("")
      : `<p class="t-small t-muted">Sem detalhes de exercicios registrados nesta sessao.</p>`;

    const html = `
      <p class="t-eyebrow">${escapeHtml(fmt[0].toUpperCase() + fmt.slice(1))}</p>
      <h3 style="margin:4px 0 12px">${escapeHtml(session.dayName || "Treino")}</h3>
      <div class="grid grid-3" style="gap:8px">
        <div class="text-center"><strong class="t-mono" style="font-size:18px">${session.sets?.length || 0}</strong><p class="t-small t-muted">series registradas</p></div>
        <div class="text-center"><strong class="t-mono" style="font-size:18px">${session.sets?.length || 0}</strong><p class="t-small t-muted">series</p></div>
        <div class="text-center"><strong class="t-mono" style="font-size:18px">${dur}</strong><p class="t-small t-muted">duracao</p></div>
      </div>
      <h4 class="mt-4" style="margin-bottom:6px">Exercicios realizados</h4>
      ${exerciseRows}
      <p class="t-small t-muted mt-3" style="text-align:center">+${session.xp || 0} XP · (analise IA chega em breve)</p>
    `;
    const footer = `<div class="row"><button class="btn ghost compact" id="lt-goto-history" type="button">Ver no historico</button></div>`;
    if (Forja.modal?.open) {
      const m = Forja.modal.open({ title: "Detalhes do treino", html, footer, maxWidth: 560 });
      m.root.querySelector("#lt-goto-history")?.addEventListener("click", () => {
        m.close();
        Forja.router?.go?.("history");
      });
    }
  }

  function estimatedDuration(day) {
    const baseSecs = day.exercises.reduce((acc, ex) => acc + (Number(ex.sets) || 0) * (Number(ex.rest) || 60 + 30), 0);
    return Math.max(25, Math.round(baseSecs / 60));
  }

  function formatRelative(iso) {
    const diff = (Date.now() - new Date(iso).getTime()) / 60000;
    if (diff < 60) return `${Math.round(diff)}min`;
    if (diff < 1440) return `${Math.round(diff / 60)}h`;
    const days = Math.round(diff / 1440);
    return days === 1 ? "ontem" : `${days}d`;
  }

  function bind(user) {
    document.querySelectorAll("[data-action]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const action = btn.dataset.action;
        if (action === "start-workout") {
          const plan = user?.activePlan;
          if (!plan || !plan.days?.length) {
            Forja.utils.toast("Você ainda não tem um plano ativo. Vá em Conta.", "error");
            return;
          }
          const next = nextTrainingDay(user);
          const dayIndex = plan.days.findIndex((d) => d.name === next?.name);
          Forja.router.go("workout", { day: Math.max(0, dayIndex) });
        }
        if (action === "goto-progress") Forja.router.go("progress");
        if (action === "goto-history") Forja.router.go("history");
        if (action === "goto-calendar") Forja.router.go("calendar");
        if (action === "goto-settings") Forja.router.go("settings");
        if (action === "goto-billing") Forja.router.go("billing");
        if (action === "dismiss-metric-reminder") {
          // V1.2.1-beta.1 — dismiss leve, somente nesta sessao.
          document.querySelector("[data-metric-reminder]")?.remove();
        }
        // V1.2.2-RC1: abre modal com detalhes do ultimo treino (dashboard).
        if (action === "open-last-session") {
          const lastId = btn.dataset.lastId;
          const session = (Forja.store.state.sessions || []).find((s) => String(s.id) === lastId)
            || userSessions(user)[0];
          if (session) openLastSessionModal(session);
        }
      });
    });

    // Cliques nos cards da seleção do plano (acordeão)
    document.querySelectorAll("[data-day-index]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        Forja.router.go("workout", { day: Number(btn.dataset.dayIndex) });
      });
    });
  }

  Forja.screens = Forja.screens || {};
  Forja.screens.dashboard = { view, bind };
})(window);
