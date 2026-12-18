/* ============================================================
   FORJA — Calendário de Treinos (V1.1.1 P2)
   Mostra mês corrente, status por dia, % concluído e comentários.
   Cores: 0% vermelho, 1-99% laranja, 100% verde, neutro = sem treino previsto.
   Comentários: armazenados em localStorage por usuário (chave: forja:dayComments:<email>).
                Camada local — uma migração futura pode subir para Supabase.
   ============================================================ */
(function attachCalendarScreen(global) {
  const Forja = global.Forja || (global.Forja = {});
  const { escapeHtml, toast } = Forja.utils;
  const UI = Forja.uiKit;

  // ---------- Persistência local de comentários ----------
  function commentsKey(user) {
    return `forja:dayComments:${user?.email || "anon"}`;
  }
  function loadComments(user) {
    try {
      const raw = localStorage.getItem(commentsKey(user));
      return raw ? JSON.parse(raw) : {};
    } catch (_) { return {}; }
  }
  function saveComments(user, map) {
    try { localStorage.setItem(commentsKey(user), JSON.stringify(map)); } catch (_) {}
  }

  // ---------- Helpers de data ----------
  function ymd(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${dd}`;
  }
  function parseYm(s) {
    const [y, m] = (s || "").split("-").map(Number);
    if (!y || !m) {
      const t = new Date();
      return { year: t.getFullYear(), month: t.getMonth() };
    }
    return { year: y, month: m - 1 };
  }
  function currentYm() {
    return Forja.store.state.calendarYm || (() => {
      const t = new Date();
      return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}`;
    })();
  }
  function shiftYm(ym, delta) {
    const { year, month } = parseYm(ym);
    const d = new Date(year, month + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }
  function monthLabel(ym) {
    const { year, month } = parseYm(ym);
    const names = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
    return `${names[month]} ${year}`;
  }

  // ---------- Agregação ----------
  // Para cada dia do mês, calcula:
  //   sessionsCount, pctCompleted (média entre sessões do dia, ou 0 se houver dia planejado mas sem sessão)
  //   planned: se o dia da semana tem treino previsto no plano ativo
  //   comment: string opcional
  function buildMonth(user, ym) {
    const { year, month } = parseYm(ym);
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    const daysInMonth = last.getDate();
    const startWeekday = (first.getDay() + 6) % 7; // segunda = 0
    const sessions = (Forja.store.state.sessions || []).filter((s) => s.email === user.email);
    const comments = loadComments(user);
    const planDayCount = user.activePlan?.days?.length || 0;

    const cells = [];
    // padding inicial (segunda=0 ... domingo=6)
    for (let i = 0; i < startWeekday; i += 1) cells.push({ type: "pad" });

    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = new Date(year, month, day);
      const key = ymd(date);
      const daySessions = sessions.filter((s) => ymd(new Date(s.finishedAt)) === key);
      // pct = média das sessões; se nenhuma, fica null (=> exibe estado neutro a menos que tenha comentário)
      let pct = null;
      if (daySessions.length) {
        const acc = daySessions.reduce((sum, s) => sum + sessionCompletionPct(s, user), 0);
        pct = Math.round(acc / daySessions.length);
      }
      // dia da semana planejado? assume rotação simples sobre planDays
      const weekday = (date.getDay() + 6) % 7; // seg=0
      const planned = planDayCount > 0 && weekday < planDayCount;
      cells.push({
        type: "day",
        key,
        day,
        date,
        sessions: daySessions,
        pct,
        planned,
        comment: comments[key] || "",
        isToday: ymd(new Date()) === key,
      });
    }
    return cells;
  }

  // V1.2.0 — BUG 02 FIX: percentual de conclusão agora usa séries planejadas reais quando disponível.
  // Antes, qualquer sessão com >=1 série virava 100% — o que distorcia a aderencia.
  // Agora:
  //   1) Cruzamos dayName com user.activePlan para obter o nº total de séries planejadas.
  //   2) % = séries logadas / séries planejadas (cap 100%).
  //   3) Se não há plano de referência, fallback: sessão com sets >= 1 = 100% (como antes).
  // Mantemos a regra de cores: 0% vermelho, 1-99% laranja, 100% verde.
  function sessionCompletionPct(session, user) {
    const sets = session.sets || [];
    if (sets.length === 0) return 0;
    const plannedDay = (user?.activePlan?.days || []).find((d) => d.name === session.dayName);
    if (!plannedDay) return 100; // fallback histórico (sem plano de referência)
    const totalPlanned = (plannedDay.exercises || []).reduce((sum, ex) => sum + (Number(ex.sets) || 0), 0);
    if (totalPlanned <= 0) return 100;
    const pct = Math.round((sets.length / totalPlanned) * 100);
    return Math.max(0, Math.min(100, pct));
  }

  // ---------- View ----------
  function view(user) {
    const ym = currentYm();
    const cells = buildMonth(user, ym);
    const totals = aggregateMonth(cells);

    return `
      <div class="page">
        <p class="t-eyebrow">Calendário</p>
        <div class="row-between">
          <h1 class="t-h1">${escapeHtml(monthLabel(ym))}</h1>
          <div class="row">
            <button class="btn ghost compact" data-cal-nav="prev" aria-label="Mês anterior">‹</button>
            <button class="btn ghost compact" data-cal-nav="today">Hoje</button>
            <button class="btn ghost compact" data-cal-nav="next" aria-label="Próximo mês">›</button>
          </div>
        </div>

        <section class="grid grid-3 mt-4">
          ${UI.statCard({ label: "Treinos concluídos", value: totals.done, delta: `${totals.scheduled} previstos` })}
          ${UI.statCard({ label: "Aderência",          value: `${totals.adherencePct}%`, delta: totals.adherencePct >= 75 ? "ótima" : totals.adherencePct >= 50 ? "boa" : "atenção", deltaDir: totals.adherencePct >= 50 ? "up" : "down" })}
          ${UI.statCard({ label: "Comentários",        value: totals.commentsCount, delta: "anotações do mês" })}
        </section>

        <section class="card mt-5 forja-calendar">
          <!-- V1.2.1-beta.1 — P0-4 defesa: spans com display:block inline
               garantem cabeçalho legivel mesmo sem CSS. -->
          <div class="cal-weekdays" style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center">
            <span style="display:block">Seg</span><span style="display:block">Ter</span><span style="display:block">Qua</span><span style="display:block">Qui</span><span style="display:block">Sex</span><span style="display:block">Sáb</span><span style="display:block">Dom</span>
          </div>
          <div class="cal-grid">
            ${cells.map(renderCell).join("")}
          </div>
          <div class="cal-legend mt-3">
            <span><i class="dot dot-red"></i> 0%</span>
            <span><i class="dot dot-amber"></i> 1–99%</span>
            <span><i class="dot dot-green"></i> 100%</span>
            <span><i class="dot dot-mute"></i> sem treino</span>
          </div>
        </section>

        <!-- Painel de detalhes do dia selecionado -->
        <section id="cal-day-panel" class="card mt-5 hidden"></section>
      </div>
    `;
  }

  function aggregateMonth(cells) {
    let scheduled = 0;
    let done = 0;
    let commentsCount = 0;
    cells.forEach((c) => {
      if (c.type !== "day") return;
      if (c.planned) scheduled += 1;
      if (c.pct === 100) done += 1;
      if (c.comment) commentsCount += 1;
    });
    const adherencePct = scheduled ? Math.round((done / scheduled) * 100) : 0;
    return { scheduled, done, commentsCount, adherencePct };
  }

  function renderCell(c) {
    if (c.type === "pad") return `<div class="cal-cell pad"></div>`;
    const cls = colorClass(c);
    const badge = c.comment ? `<span class="cal-note" title="Tem comentário">✎</span>` : "";
    const todayCls = c.isToday ? " today" : "";
    const pctText = c.pct === null ? "" : `<span class="cal-pct">${c.pct}%</span>`;
    return `
      <button class="cal-cell day ${cls}${todayCls}" data-cal-day="${c.key}" aria-label="Dia ${c.day}">
        <span class="cal-num">${c.day}</span>
        ${pctText}
        ${badge}
      </button>
    `;
  }

  // V1.2.2-RC1 — Spec "Consistência": gradiente progressivo (5 faixas).
  // Preserva pctClass (3 faixas) como fallback se pctBand não existir.
  function colorClass(c) {
    if (c.pct === null) return c.planned ? "is-planned" : "is-mute";
    const band = Forja.utils?.pctBand?.(c.pct);
    if (band) return band;
    const cls = Forja.utils?.pctClass?.(c.pct);
    if (cls) return cls;
    if (c.pct >= 75) return "is-green";
    if (c.pct >= 30) return "is-amber";
    return "is-red";
  }

  // ---------- Detalhes do dia (V1.2.2-RC1: MODAL no lugar do painel inline) ----------
  function renderDayPanel(user, key) {
    const date = new Date(key + "T00:00:00");
    const sessions = (Forja.store.state.sessions || []).filter(
      (s) => s.email === user.email && ymd(new Date(s.finishedAt)) === key
    );
    const comments = loadComments(user);
    const current = comments[key] || "";
    const fmt = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" }).format(date);

    // V1.2.2-RC1: prefere modal (Forja.modal.open). Fallback para painel inline existente.
    if (Forja.modal?.open) {
      const html = `
        ${sessions.length ? `
          <div class="stack-2">
            ${sessions.map((s) => sessionRow(s, user)).join("")}
          </div>
        ` : `<p class="t-small t-muted">Nenhum treino registrado neste dia.</p>`}
        <div class="mt-4">
          <p class="t-eyebrow">Anotação do dia</p>
          <textarea id="cal-comment" rows="3" placeholder="Ex.: dormi mal, ombro dolorido, treino excelente, aumentar carga...">${escapeHtml(current)}</textarea>
          <div class="row mt-2">
            <button class="btn primary compact" data-cal-save type="button">Salvar anotação</button>
            ${current ? `<button class="btn ghost compact" data-cal-delete type="button">Apagar</button>` : ""}
          </div>
        </div>
      `;
      const m = Forja.modal.open({ title: fmt[0].toUpperCase() + fmt.slice(1), html, maxWidth: 540 });
      const root = m.root;
      root.querySelector("[data-cal-save]")?.addEventListener("click", () => {
        const txt = root.querySelector("#cal-comment").value.trim();
        const all = loadComments(user);
        if (txt) all[key] = txt; else delete all[key];
        saveComments(user, all);
        toast("Anotação salva.", "success");
        const cell = document.querySelector(`[data-cal-day="${key}"]`);
        const has = cell?.querySelector(".cal-note");
        if (txt && !has) cell?.insertAdjacentHTML("beforeend", `<span class="cal-note">✎</span>`);
        if (!txt && has) has.remove();
      });
      root.querySelector("[data-cal-delete]")?.addEventListener("click", () => {
        const all = loadComments(user);
        delete all[key];
        saveComments(user, all);
        root.querySelector("#cal-comment").value = "";
        document.querySelector(`[data-cal-day="${key}"] .cal-note`)?.remove();
        toast("Anotação apagada.", "success");
      });
      return;
    }

    // Fallback: painel inline (preservado para compat caso Forja.modal falte).
    const panel = document.querySelector("#cal-day-panel");
    if (!panel) return;
    panel.classList.remove("hidden");
    panel.innerHTML = `
      <div class="row-between">
        <div>
          <p class="t-eyebrow">Dia selecionado</p>
          <h2 class="t-h2">${escapeHtml(fmt[0].toUpperCase() + fmt.slice(1))}</h2>
        </div>
        <button class="btn ghost compact" data-cal-close>Fechar</button>
      </div>

      ${sessions.length ? `
        <div class="stack-2 mt-4">
          ${sessions.map((s) => sessionRow(s, user)).join("")}
        </div>
      ` : `<p class="t-small t-muted mt-3">Nenhum treino registrado neste dia.</p>`}

      <div class="mt-4">
        <p class="t-eyebrow">Anotação do dia</p>
        <textarea id="cal-comment" rows="3" placeholder="Ex.: dormi mal, ombro dolorido, treino excelente, aumentar carga...">${escapeHtml(current)}</textarea>
        <div class="row mt-2">
          <button class="btn primary compact" data-cal-save>Salvar anotação</button>
          ${current ? `<button class="btn ghost compact" data-cal-delete>Apagar</button>` : ""}
        </div>
      </div>
    `;

    panel.querySelector("[data-cal-close]")?.addEventListener("click", () => {
      panel.classList.add("hidden");
      panel.innerHTML = "";
    });
    panel.querySelector("[data-cal-save]")?.addEventListener("click", () => {
      const txt = panel.querySelector("#cal-comment").value.trim();
      const all = loadComments(user);
      if (txt) all[key] = txt; else delete all[key];
      saveComments(user, all);
      toast("Anotação salva.", "success");
      // Atualiza ✎ no botão da célula sem re-render geral
      const cell = document.querySelector(`[data-cal-day="${key}"]`);
      const has = cell?.querySelector(".cal-note");
      if (txt && !has) cell?.insertAdjacentHTML("beforeend", `<span class="cal-note">✎</span>`);
      if (!txt && has) has.remove();
    });
    panel.querySelector("[data-cal-delete]")?.addEventListener("click", () => {
      const all = loadComments(user);
      delete all[key];
      saveComments(user, all);
      panel.querySelector("#cal-comment").value = "";
      document.querySelector(`[data-cal-day="${key}"] .cal-note`)?.remove();
      toast("Anotação apagada.", "success");
    });
  }

  function sessionRow(s, user) {
    const vol = (s.sets || []).reduce((acc, st) => acc + Number(st.weight || 0) * Number(st.reps || 0), 0)
              || Number(s.totalVolume || 0);
    const pct = sessionCompletionPct(s, user);
    const pctClass = pct === 100 ? "good" : pct >= 1 ? "warn" : "danger";
    return `
      <div class="row-between" style="padding:var(--s-2) 0;border-bottom:1px solid var(--border)">
        <div>
          <strong>${escapeHtml(s.dayName || "Treino")}</strong>
          <p class="t-small t-muted">${(s.sets || []).length} séries · ${Math.round(vol)} kg total · +${s.xp || 0} XP</p>
        </div>
        <span class="pill ${pctClass}">${pct}%</span>
      </div>
    `;
  }

  // ---------- Bind ----------
  function bind(user) {
    document.querySelectorAll("[data-cal-nav]").forEach((b) => {
      b.addEventListener("click", () => {
        const dir = b.dataset.calNav;
        const cur = currentYm();
        let next = cur;
        if (dir === "prev") next = shiftYm(cur, -1);
        else if (dir === "next") next = shiftYm(cur, +1);
        else if (dir === "today") {
          const t = new Date();
          next = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}`;
        }
        Forja.store.state.calendarYm = next;
        Forja.ui.refreshCurrentRoute();
      });
    });
    document.querySelectorAll("[data-cal-day]").forEach((b) => {
      b.addEventListener("click", () => renderDayPanel(user, b.dataset.calDay));
    });
  }

  Forja.screens = Forja.screens || {};
  Forja.screens.calendar = { view, bind };
})(window);
