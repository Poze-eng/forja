/* ============================================================
   FORJA v1.2.1-beta.1 - Galeria de conquistas.
   Modal acessivel via Conta. NAO altera gamification.js: apenas LEITURA
   do catalogo Forja.gamification.BADGES e do contexto avaliado.
   Lista desbloqueadas, bloqueadas e progresso (quando aplicavel).
   ============================================================ */
(function attachAchievementGallery(global) {
  const Forja = global.Forja || (global.Forja = {});
  const escapeHtml = Forja.utils?.escapeHtml || ((s) => String(s ?? ""));

  // Heuristica: a partir das regras (que recebem context), inferimos
  // o "progresso" sem reescrever a regra. Se a regra usa thresholds
  // conhecidos (sessions, sessions7d, sessions30d, totalVolume, streak,
  // level, prCount, earlyMorning, lateNight) cobrimos os principais.
  // V1.2.2-RC1: tabelas estendidas para o catalogo de 100 conquistas.
  function progressFor(badge, context) {
    const sessTotal = context.sessions?.length || 0;
    const setsTotal = (context.sessions || []).reduce((s, sess) => s + ((sess.sets && sess.sets.length) || 0), 0);
    const distinctDays = new Set((context.sessions || []).map((s) => s.dayName).filter(Boolean)).size;
    const vol = Math.round(context.totalVolume || 0);
    const meta = {
      // Originais
      first_blood:  { cur: sessTotal, target: 1, unit: "treinos" },
      week_3:       { cur: context.sessions7d || 0, target: 3, unit: "/ 7d" },
      month_12:     { cur: context.sessions30d || 0, target: 12, unit: "/ 30d" },
      volume_5k:    { cur: vol, target: 5000, unit: "kg" },
      volume_50k:   { cur: vol, target: 50000, unit: "kg" },
      streak_7:     { cur: context.streak || 0, target: 7, unit: "dias" },
      streak_30:    { cur: context.streak || 0, target: 30, unit: "dias" },
      pr_first:     { cur: context.prCount || 0, target: 1, unit: "PRs" },
      pr_master:    { cur: context.prCount || 0, target: 10, unit: "PRs" },
      level_5:      { cur: context.level || 1, target: 5, unit: "nivel" },
      level_10:     { cur: context.level || 1, target: 10, unit: "nivel" },
      early_bird:   { cur: context.earlyMorning ? 1 : 0, target: 1, unit: "antes 7h" },
      night_owl:    { cur: context.lateNight ? 1 : 0, target: 1, unit: "apos 22h" },
      // Estendidos — streak
      streak_3:   { cur: context.streak || 0, target: 3,   unit: "dias" },
      streak_14:  { cur: context.streak || 0, target: 14,  unit: "dias" },
      streak_21:  { cur: context.streak || 0, target: 21,  unit: "dias" },
      streak_60:  { cur: context.streak || 0, target: 60,  unit: "dias" },
      streak_100: { cur: context.streak || 0, target: 100, unit: "dias" },
      streak_180: { cur: context.streak || 0, target: 180, unit: "dias" },
      streak_365: { cur: context.streak || 0, target: 365, unit: "dias" },
      // 7d
      week_1: { cur: context.sessions7d || 0, target: 1, unit: "/ 7d" },
      week_2: { cur: context.sessions7d || 0, target: 2, unit: "/ 7d" },
      week_4: { cur: context.sessions7d || 0, target: 4, unit: "/ 7d" },
      week_5: { cur: context.sessions7d || 0, target: 5, unit: "/ 7d" },
      week_6: { cur: context.sessions7d || 0, target: 6, unit: "/ 7d" },
      week_7: { cur: context.sessions7d || 0, target: 7, unit: "/ 7d" },
      // 30d
      month_4:  { cur: context.sessions30d || 0, target: 4,  unit: "/ 30d" },
      month_8:  { cur: context.sessions30d || 0, target: 8,  unit: "/ 30d" },
      month_16: { cur: context.sessions30d || 0, target: 16, unit: "/ 30d" },
      month_20: { cur: context.sessions30d || 0, target: 20, unit: "/ 30d" },
      month_25: { cur: context.sessions30d || 0, target: 25, unit: "/ 30d" },
      month_30: { cur: context.sessions30d || 0, target: 30, unit: "/ 30d" },
      // sessions total
      sessions_3:    { cur: sessTotal, target: 3, unit: "treinos" },
      sessions_5:    { cur: sessTotal, target: 5, unit: "treinos" },
      sessions_10:   { cur: sessTotal, target: 10, unit: "treinos" },
      sessions_25:   { cur: sessTotal, target: 25, unit: "treinos" },
      sessions_50:   { cur: sessTotal, target: 50, unit: "treinos" },
      sessions_75:   { cur: sessTotal, target: 75, unit: "treinos" },
      sessions_100:  { cur: sessTotal, target: 100, unit: "treinos" },
      sessions_150:  { cur: sessTotal, target: 150, unit: "treinos" },
      sessions_200:  { cur: sessTotal, target: 200, unit: "treinos" },
      sessions_365:  { cur: sessTotal, target: 365, unit: "treinos" },
      sessions_500:  { cur: sessTotal, target: 500, unit: "treinos" },
      sessions_1000: { cur: sessTotal, target: 1000, unit: "treinos" },
      // sets
      first_5_sets: { cur: setsTotal, target: 5, unit: "series" },
      sets_10:    { cur: setsTotal, target: 10, unit: "series" },
      sets_25:    { cur: setsTotal, target: 25, unit: "series" },
      sets_50:    { cur: setsTotal, target: 50, unit: "series" },
      sets_100:   { cur: setsTotal, target: 100, unit: "series" },
      sets_250:   { cur: setsTotal, target: 250, unit: "series" },
      sets_500:   { cur: setsTotal, target: 500, unit: "series" },
      sets_1000:  { cur: setsTotal, target: 1000, unit: "series" },
      sets_2500:  { cur: setsTotal, target: 2500, unit: "series" },
      sets_5000:  { cur: setsTotal, target: 5000, unit: "series" },
      sets_10k:   { cur: setsTotal, target: 10000, unit: "series" },
      // volume
      volume_1k:   { cur: vol, target: 1000,    unit: "kg" },
      volume_2_5k: { cur: vol, target: 2500,    unit: "kg" },
      volume_10k:  { cur: vol, target: 10000,   unit: "kg" },
      volume_25k:  { cur: vol, target: 25000,   unit: "kg" },
      volume_100k: { cur: vol, target: 100000,  unit: "kg" },
      volume_250k: { cur: vol, target: 250000,  unit: "kg" },
      volume_500k: { cur: vol, target: 500000,  unit: "kg" },
      volume_750k: { cur: vol, target: 750000,  unit: "kg" },
      volume_1m:   { cur: vol, target: 1000000, unit: "kg" },
      // level
      level_2:   { cur: context.level || 1, target: 2,   unit: "nivel" },
      level_3:   { cur: context.level || 1, target: 3,   unit: "nivel" },
      level_4:   { cur: context.level || 1, target: 4,   unit: "nivel" },
      level_7:   { cur: context.level || 1, target: 7,   unit: "nivel" },
      level_15:  { cur: context.level || 1, target: 15,  unit: "nivel" },
      level_20:  { cur: context.level || 1, target: 20,  unit: "nivel" },
      level_25:  { cur: context.level || 1, target: 25,  unit: "nivel" },
      level_30:  { cur: context.level || 1, target: 30,  unit: "nivel" },
      level_40:  { cur: context.level || 1, target: 40,  unit: "nivel" },
      level_50:  { cur: context.level || 1, target: 50,  unit: "nivel" },
      level_75:  { cur: context.level || 1, target: 75,  unit: "nivel" },
      level_100: { cur: context.level || 1, target: 100, unit: "nivel" },
      // PRs
      pr_3:   { cur: context.prCount || 0, target: 3,   unit: "PRs" },
      pr_5:   { cur: context.prCount || 0, target: 5,   unit: "PRs" },
      pr_25:  { cur: context.prCount || 0, target: 25,  unit: "PRs" },
      pr_50:  { cur: context.prCount || 0, target: 50,  unit: "PRs" },
      pr_100: { cur: context.prCount || 0, target: 100, unit: "PRs" },
      // variedade
      variedade_2: { cur: distinctDays, target: 2, unit: "dias do plano" },
      variedade_3: { cur: distinctDays, target: 3, unit: "dias do plano" },
      variedade_5: { cur: distinctDays, target: 5, unit: "dias do plano" },
      variedade_7: { cur: distinctDays, target: 7, unit: "dias do plano" },
      // micro
    };
    return meta[badge.code] || null;
  }

  function badgeIcon(code) {
    const map = {
      // Originais
      first_blood: "🩸", week_3: "📅", month_12: "🗓️",
      volume_5k: "🏋️", volume_50k: "💪",
      streak_7: "🔥", streak_30: "⚡",
      pr_first: "🎯", pr_master: "🏆",
      level_5: "⭐", level_10: "🌟",
      early_bird: "🌅", night_owl: "🌙",
      // V1.2.2-RC1 — catalogo estendido
      streak_3: "🔥", streak_14: "🔥", streak_21: "🧘", streak_60: "♨️",
      streak_100: "💎", streak_180: "🪨", streak_365: "👑",
      week_1: "📆", week_2: "📆", week_4: "📅", week_5: "📅", week_6: "🗓️", week_7: "🗓️",
      month_4: "📔", month_8: "📘", month_16: "📕", month_20: "📗", month_25: "📙", month_30: "📚",
      sessions_3: "🎽", sessions_5: "🥋", sessions_10: "🎖️", sessions_25: "🥉",
      sessions_50: "🥈", sessions_75: "🥇", sessions_100: "💯", sessions_150: "🏵️",
      sessions_200: "🎯", sessions_365: "📅", sessions_500: "🏅", sessions_1000: "👑",
      first_5_sets: "✔️",
      sets_10: "📊", sets_25: "📈", sets_50: "📈", sets_100: "📊", sets_250: "📊",
      sets_500: "📊", sets_1000: "💪", sets_2500: "💪", sets_5000: "🦾", sets_10k: "🦾",
      volume_1k: "⚖️", volume_2_5k: "⚖️", volume_10k: "🏋️", volume_25k: "🏋️‍♂️",
      volume_100k: "🏋️‍♀️", volume_250k: "🦾", volume_500k: "💎", volume_750k: "💠", volume_1m: "👑",
      level_2: "⭐", level_3: "⭐", level_4: "⭐", level_7: "🌟", level_15: "🌟",
      level_20: "✨", level_25: "✨", level_30: "🚀", level_40: "🚀", level_50: "🛸", level_75: "🌠", level_100: "👑",
      pr_3: "🎯", pr_5: "🎯", pr_25: "🏆", pr_50: "🏆", pr_100: "👑",
      marco_iniciante: "🟢", marco_intermediario: "🟠", marco_avancado: "🔴",
      marco_disciplina: "🧱", marco_volume_consistente: "🏗️",
      marco_meio_ano: "🌗", marco_ano_completo: "🌕",
      dawn_3: "🌅", owl_3: "🌙", mix_owl_dawn: "☀️🌙",
      variedade_2: "🔀", variedade_3: "🔀", variedade_5: "🎲", variedade_7: "🎰",
      evol_kickoff: "🚀", evol_voo: "✈️", evol_orbita: "🛰️",
    };
    return map[code] || "🏅";
  }

  // V1.2.2-RC1: categorias do catalogo estendido (filtro visual).
  const CATEGORIES = [
    { key: "all",          label: "Todas" },
    { key: "treinos",      label: "Treinos" },
    { key: "series",       label: "Series" },
    { key: "consistencia", label: "Consistencia" },
    { key: "frequencia",   label: "Frequencia" },
    { key: "evolucao",     label: "Evolucao" },
    { key: "xp",           label: "XP / Nivel" },
    { key: "progressao",   label: "Progressao" },
    { key: "marcos",       label: "Marcos" },
    { key: "perfil",       label: "Perfil" },
    { key: "biblioteca",   label: "Biblioteca" },
  ];

  function categoryOf(badge) {
    if (badge.category) return badge.category;
    // Heuristica para badges originais sem campo category.
    const code = badge.code || "";
    if (code === "first_blood") return "treinos";
    if (code.startsWith("streak_")) return "consistencia";
    if (code.startsWith("week_") || code.startsWith("month_")) return "frequencia";
    if (code.startsWith("volume_")) return "evolucao";
    if (code.startsWith("level_")) return "xp";
    if (code.startsWith("pr_")) return "progressao";
    if (code === "early_bird" || code === "night_owl") return "perfil";
    return "treinos";
  }

  function open(user) {
    if (!user) return;
    if (!Forja.gamification?.evaluateBadges) return;
    const sessions = (Forja.store?.state?.sessions || []).filter((s) => s.email === user.email);
    const { unlocked, context } = Forja.gamification.evaluateBadges({ user, sessions });
    const unlockedCodes = new Set(unlocked.map((b) => b.code));
    const all = Forja.gamification.BADGES || [];

    document.querySelector(".achv-gallery")?.remove();
    const el = document.createElement("div");
    el.className = "achv-gallery forja-modal";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.innerHTML = `
      <div class="forja-modal-backdrop" data-close></div>
      <div class="forja-modal-card achv-gallery-card">
        <div class="row-between">
          <div>
            <p class="t-eyebrow">Conquistas</p>
            <h2 class="t-h2">${unlocked.length} de ${all.length} desbloqueadas</h2>
            <p class="achv-gallery-summary">${unlocked.length} ✓ · ${all.length - unlocked.length} pendentes</p>
          </div>
          <button class="btn ghost compact" data-close aria-label="Fechar">✕</button>
        </div>

        <div class="achv-gallery-categories" role="tablist">
          ${CATEGORIES.map((c, i) => `<span class="cat-chip ${i === 0 ? "active" : ""}" data-cat="${c.key}" role="tab">${escapeHtml(c.label)}</span>`).join("")}
        </div>

        <div class="achv-gallery-list mt-3" data-list>
          ${all.map((b) => renderRow(b, unlockedCodes.has(b.code), context)).join("")}
        </div>
      </div>
    `;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("open"));

    el.querySelectorAll("[data-close]").forEach((c) => c.addEventListener("click", () => close(el)));

    // Filtro por categoria
    el.querySelectorAll("[data-cat]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const key = chip.dataset.cat;
        el.querySelectorAll("[data-cat]").forEach((c) => c.classList.toggle("active", c === chip));
        const list = el.querySelector("[data-list]");
        if (!list) return;
        const filtered = key === "all" ? all : all.filter((b) => categoryOf(b) === key);
        list.innerHTML = filtered.length
          ? filtered.map((b) => renderRow(b, unlockedCodes.has(b.code), context)).join("")
          : `<p class="t-small t-muted" style="text-align:center;padding:24px">Nenhuma conquista nesta categoria.</p>`;
      });
    });
  }

  function renderRow(badge, isUnlocked, context) {
    const prog = progressFor(badge, context);
    const pct = prog
      ? Math.max(0, Math.min(100, Math.round((prog.cur / prog.target) * 100)))
      : (isUnlocked ? 100 : 0);
    const cls = isUnlocked ? "is-unlocked" : "is-locked";
    return `
      <article class="achv-row ${cls}">
        <span class="achv-row-icon">${badgeIcon(badge.code)}</span>
        <div class="achv-row-info">
          <strong>${escapeHtml(badge.title)}</strong>
          <p class="t-small t-muted">${escapeHtml(badge.desc)}</p>
          ${prog ? `
            <div class="achv-row-progress">
              <div class="progress thin"><div class="bar" style="width:${pct}%"></div></div>
              <span class="t-small t-muted">${prog.cur} / ${prog.target} ${escapeHtml(prog.unit)}</span>
            </div>
          ` : ""}
        </div>
        <span class="achv-row-status">${isUnlocked ? "✓" : "🔒"}</span>
      </article>
    `;
  }

  function close(el) {
    el.classList.remove("open");
    setTimeout(() => el.remove(), 200);
  }

  function openBadge(code, unlockedAt) {
    const badge = Forja.gamification?.BADGES?.find((item) => item.code === code);
    if (!badge) return false;
    const date = new Date(unlockedAt);
    const dateLabel = Number.isNaN(date.getTime()) ? "Data indisponível" : date.toLocaleString();
    document.querySelector(".achv-detail")?.remove();
    const el = document.createElement("div");
    el.className = "achv-detail forja-modal";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", `Conquista ${badge.title}`);
    el.innerHTML = `
      <div class="forja-modal-backdrop" data-close></div>
      <div class="forja-modal-card">
        <div class="row-between">
          <p class="t-eyebrow">Conquista desbloqueada</p>
          <button class="btn ghost compact" data-close type="button" aria-label="Fechar">✕</button>
        </div>
        <span class="achv-row-icon" aria-hidden="true">${badgeIcon(badge.code)}</span>
        <h2 class="t-h2 mt-3">${escapeHtml(badge.title)}</h2>
        <p class="t-body t-muted mt-2">${escapeHtml(badge.desc)}</p>
        <p class="t-small t-muted mt-3">Requisito alcançado: ${escapeHtml(badge.desc)}</p>
        <p class="t-small t-muted mt-1">Desbloqueada em ${escapeHtml(dateLabel)}</p>
      </div>
    `;
    document.body.appendChild(el);
    el.querySelectorAll("[data-close]").forEach((button) => button.addEventListener("click", () => close(el)));
    requestAnimationFrame(() => {
      el.classList.add("open");
      el.querySelector("button[data-close]")?.focus();
    });
    return true;
  }

  Forja.achievementGallery = { open, openBadge };
})(window);
