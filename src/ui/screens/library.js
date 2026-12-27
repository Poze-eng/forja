/* ============================================================
   FORJA — Biblioteca V2 (V1.2.0)
   - Mobile-first responsivo (corrigido).
   - Busca textual + filtros múltiplos (chips combinatórios).
   - Filtro por experiência (Iniciante / Intermediário / Avançado).
   - Estrutura muscular detalhada (peito sup/médio/inf, deltoide ant/lat/post, etc.).
   - Sistema de mídia preparado para GIF/vídeo/áudio/IA autorais.
   - Modal mantido (5 blocos PT-BR).
   ============================================================ */
(function attachLibraryScreen(global) {
  const Forja = global.Forja || (global.Forja = {});
  const { escapeHtml } = Forja.utils;
  const UI = Forja.uiKit;
  const PER_PAGE = 24;
  let muscleSheetKeyHandler = null;
  const MUSCLE_TARGETS = Forja.muscleAvatar.targets;

  function selectedMuscleTargets() {
    const value = Forja.store.state.libraryMuscleTargets;
    return Array.isArray(value) ? value : [];
  }

  function muscleDraftTargets() {
    const value = Forja.store.state.libraryMuscleDraft;
    return Array.isArray(value) ? value : selectedMuscleTargets();
  }

  function matchesMuscleTarget(ex, key) {
    return Forja.muscleAvatar.matchesTarget(ex, key);
  }

  function avatarSvg(keys, label = "Mapa muscular", options = {}) {
    return Forja.muscleAvatar.render({}, {
      selected: keys,
      label,
      view: options.view,
      interactive: options.interactive ?? true,
    });
  }

  function exerciseWithMuscleData(ex) {
    const catalogExercise = Forja.workoutEngine.exerciseByName(ex.name) || {};
    return {
      ...catalogExercise,
      ...ex,
      primaryMuscles: ex.primaryMuscles?.length
        ? ex.primaryMuscles
        : catalogExercise.primaryMuscles || catalogExercise.muscles || [],
      secondaryMuscles: ex.secondaryMuscles?.length
        ? ex.secondaryMuscles
        : catalogExercise.secondaryMuscles || [],
    };
  }

  function muscleInfoForExercise(ex) {
    return Forja.muscleAvatar.musclesForExercise(exerciseWithMuscleData(ex));
  }

  function avatarForExercise(ex) {
    return Forja.muscleAvatar.render(exerciseWithMuscleData(ex), { label: `Músculos envolvidos em ${ex.name}` });
  }

  // ---------- Plano por nível (mantido) ----------
  function tierRequired(level) {
    const l = String(level || "").toLowerCase();
    if (/(avan|expert|advanced)/.test(l)) return "pro_plus";
    if (/(inter|base|intermediate)/.test(l)) return "pro";
    return "free";
  }
  function userTier(user) {
    const email = String(user?.email || "").trim().toLowerCase();
    const isAdmin = user?.role === "admin" ||
      (global.ForjaConfig?.admins || []).some((allowed) => String(allowed).trim().toLowerCase() === email);
    return isAdmin || user?.isExempt || Forja.store.state.quotaStatus?.isExempt ? "pro_plus" : String(user?.tier || "free").toLowerCase();
  }
  function hasPremiumAccess(user) {
    return ["pro", "pro_plus", "proplus"].includes(userTier(user));
  }
  function canAccess(user, level) {
    const req = tierRequired(level);
    const t = userTier(user);
    if (req === "free") return true;
    if (req === "pro") return t === "pro" || t === "pro_plus" || t === "proplus";
    return t === "pro_plus" || t === "proplus";
  }

  // V1.2.0 — Estrutura muscular detalhada
  // Mapeia palavras-chave em alvos finos para enriquecer o catálogo wger/local.
  // Usa heurística sobre nome + músculos (se houver) + grupo geral.
  function detailedTargets(ex) {
    const muscles = Forja.muscleAvatar.musclesForExercise(ex);
    return [...new Set([...muscles.primary, ...muscles.secondary])]
      .map((key) => MUSCLE_TARGETS.find((target) => target.key === key)?.label)
      .filter(Boolean);
  }

  // ---------- Grupos disponíveis (mantido) ----------
  function availableGroups() {
    const all = Forja.workoutEngine.searchExercises("");
    const set = new Set();
    all.forEach((ex) => { if (ex.group) set.add(ex.group); });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }

  function availableLevels() {
    return ["Iniciante", "Intermediário", "Avançado"];
  }

  // ---------- Filtro combinatório múltiplo (V1.2.0) ----------
  // selectedGroups: Set<string>, selectedLevels: Set<string>
  function applyFilters(query, selectedGroups, selectedLevels) {
    const base = Forja.workoutEngine.searchExercises(query || "");
    return base.filter((ex) => {
      if (selectedGroups.size > 0 && !selectedGroups.has(ex.group)) return false;
      if (selectedLevels.size > 0) {
        const norm = normalizeLevel(ex.level);
        if (!selectedLevels.has(norm)) return false;
      }
      return true;
    });
  }
  function normalizeLevel(l) {
    const x = String(l || "").toLowerCase();
    if (/avan|advanced|expert/.test(x)) return "Avançado";
    if (/inter|base/.test(x)) return "Intermediário";
    return "Iniciante";
  }

  function getSelectedGroups() {
    const raw = Forja.store.state.libraryGroupsMulti;
    if (raw instanceof Set) return raw;
    const arr = Array.isArray(raw) ? raw : [];
    const set = new Set(arr);
    Forja.store.state.libraryGroupsMulti = set;
    return set;
  }
  function getSelectedLevels() {
    const raw = Forja.store.state.libraryLevelsMulti;
    if (raw instanceof Set) return raw;
    const arr = Array.isArray(raw) ? raw : [];
    const set = new Set(arr);
    Forja.store.state.libraryLevelsMulti = set;
    return set;
  }

  function view(user) {
    if (Forja.store.state.libraryChooserOpen === undefined) {
      Forja.store.state.libraryChooserOpen = !Forja.store.state.libraryFocusConfirmed;
    }
    const q = Forja.store.state.libraryQuery || "";
    const selectedGroups = getSelectedGroups();
    const selectedLevels = getSelectedLevels();
    const selectedMuscles = selectedMuscleTargets();
    const draftMuscles = muscleDraftTargets();
    const muscleView = Forja.store.state.libraryMuscleView === "back" ? "back" : "front";
    const page = Math.max(1, Number(Forja.store.state.libraryPage || 1));
    const all = applyFilters(q, selectedGroups, selectedLevels)
      .filter((ex) => selectedMuscles.length === 0 || selectedMuscles.some((key) => matchesMuscleTarget(ex, key)));
    const totalPages = Math.max(1, Math.ceil(all.length / PER_PAGE));
    const safePage = Math.min(page, totalPages);
    const slice = all.slice((safePage - 1) * PER_PAGE, (safePage - 1) * PER_PAGE + PER_PAGE);
    const planNames = new Set((user.activePlan?.days || []).flatMap((d) => d.exercises.map((e) => e.name)));
    const groups = availableGroups();
    const levels = availableLevels();
    const filtersOpen = !!Forja.store.state.libraryFiltersOpen;

    const hasMuscleAccess = hasPremiumAccess(user);
    return `
      <div class="page">
        <p class="t-eyebrow">Biblioteca</p>
        <h1 class="t-h1">Exercícios</h1>
        <p class="t-body t-muted mt-2">Escolha o foco do treino e encontre movimentos com execução e dicas em um só lugar.</p>
        <section class="card muscle-focus-summary mt-4">
          <div>
            <p class="t-eyebrow">Foco muscular</p>
            <p class="t-small t-muted">${selectedMuscles.length
              ? selectedMuscles.map((key) => MUSCLE_TARGETS.find((item) => item.key === key)?.label).filter(Boolean).map(escapeHtml).join(" · ")
              : "Explore o catálogo ou escolha os músculos que quer treinar."}</p>
          </div>
          <button class="btn ghost compact" type="button" data-muscle-open>${selectedMuscles.length ? "Alterar foco" : "Escolher foco"}</button>
        </section>

        <!-- V1.2.0 — Search + Funil (filtros expansíveis) -->
        <div class="lib-search-row card mt-4">
          <span class="lib-search-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
          </span>
          <input id="lib-search" placeholder="Buscar exercício, equipamento, grupo..." value="${escapeHtml(q)}" autocomplete="off" aria-label="Buscar">
          <button class="btn ghost compact lib-filter-toggle ${filtersOpen ? "active" : ""}" data-lib-toggle-filters aria-pressed="${filtersOpen}" aria-label="Abrir filtros">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h18M6 12h12M10 19h4"/></svg>
            <span class="lib-filter-label">Filtros</span>
            ${(selectedGroups.size + selectedLevels.size) > 0
              ? `<span class="filter-badge">${selectedGroups.size + selectedLevels.size}</span>` : ""}
          </button>
        </div>

        <div class="lib-filters-panel ${filtersOpen ? "open" : ""}" data-lib-filters>
          <div class="lib-filter-group">
            <p class="t-eyebrow">Experiência</p>
            <div class="row mt-2">
              ${levels.map((lvl) => `
                <button class="chip-multi ${selectedLevels.has(lvl) ? "selected" : ""}" data-lib-level="${escapeHtml(lvl)}" type="button">
                  ${escapeHtml(lvl)}
                </button>
              `).join("")}
            </div>
          </div>

          <div class="lib-filter-group mt-4">
            <p class="t-eyebrow">Grupos musculares (múltiplos)</p>
            <div class="row mt-2">
              ${groups.map((g) => `
                <button class="chip-multi ${selectedGroups.has(g) ? "selected" : ""}" data-lib-group-multi="${escapeHtml(g)}" type="button">
                  ${escapeHtml(g)}
                </button>
              `).join("")}
            </div>
          </div>

          ${(selectedGroups.size + selectedLevels.size) > 0 ? `
            <div class="row mt-3">
              <button class="btn ghost compact" data-lib-clear>Limpar filtros</button>
            </div>` : ""}
        </div>

        <p class="t-small t-muted mt-3" data-lib-count>${all.length} resultado${all.length === 1 ? "" : "s"}</p>

        <section class="library-grid mt-4">
          ${slice.length
            ? slice.map((ex) => libraryCard(ex, planNames.has(ex.name), user)).join("")
            : UI.emptyState({ icon: "🔍", title: "Nada encontrado", body: "Tente outro termo ou remova um filtro." })}
        </section>
        <div class="paginator" ${totalPages <= 1 ? "hidden" : ""}>
          <button class="btn ghost compact" data-page="${safePage - 1}" ${safePage <= 1 ? "disabled" : ""} aria-label="Página anterior">‹</button>
          <span class="pill" style="display:inline-flex;align-items:center">${safePage} / ${totalPages}</span>
          <button class="btn ghost compact" data-page="${safePage + 1}" ${safePage >= totalPages ? "disabled" : ""} aria-label="Próxima página">›</button>
        </div>
        ${Forja.store.state.libraryChooserOpen ? `
          <div class="muscle-sheet-backdrop" data-muscle-backdrop>
            <section class="muscle-sheet" role="dialog" aria-modal="true" aria-labelledby="muscle-sheet-title">
              <div class="muscle-sheet-grabber" aria-hidden="true"></div>
              <header class="row-between">
                <div>
                  <p class="t-eyebrow">Seu próximo treino</p>
                  <h2 class="t-h2" id="muscle-sheet-title">O QUE VOCÊ QUER TREINAR HOJE?</h2>
                </div>
                <button class="btn ghost compact icon-btn" type="button" data-muscle-close aria-label="Fechar seletor">✕</button>
              </header>
              ${hasMuscleAccess ? `
                <div class="muscle-sheet-content">
                  <div class="muscle-map-preview">
                    <div class="muscle-view-control" role="group" aria-label="Vista do mapa muscular">
                      <button type="button" data-muscle-view="front" aria-pressed="${muscleView === "front"}">Frente</button>
                      <button type="button" data-muscle-view="back" aria-pressed="${muscleView === "back"}">Costas</button>
                    </div>
                    ${avatarSvg(draftMuscles, "Mapa muscular selecionável", { view: muscleView })}
                    ${Forja.muscleAvatar.legend({}, { interactive: true, selected: draftMuscles })}
                    <p class="muscle-map-note">O mapa não mede ativação muscular.</p>
                  </div>
                  <div class="muscle-target-list">
                    ${MUSCLE_TARGETS.map((target) => `
                      <button type="button" class="muscle-target-chip ${draftMuscles.includes(target.key) ? "selected" : ""}"
                        data-muscle-target="${target.key}" aria-pressed="${draftMuscles.includes(target.key)}">
                        <span>${escapeHtml(target.label)}</span><span aria-hidden="true">${draftMuscles.includes(target.key) ? "✓" : "+"}</span>
                      </button>`).join("")}
                  </div>
                </div>
                <div class="row muscle-sheet-actions">
                  <button class="btn primary" type="button" data-muscle-save>Salvar foco e ver exercícios</button>
                  <button class="btn ghost compact" type="button" data-muscle-clear>Limpar</button>
                </div>
              ` : `
                <div class="muscle-sheet-paywall">
                  <div class="muscle-map-preview">${avatarSvg([], "Mapa muscular", { interactive: false })}
                  </div>
                  <h3 class="t-h3 mt-3">Seu treino, com foco em cada músculo</h3>
                  <p class="t-body t-muted mt-2">O mapa muscular e a seleção personalizada de exercícios fazem parte dos planos FORJA. O catálogo básico continua disponível nesta tela.</p>
                  <button class="btn primary mt-4" type="button" data-muscle-plans>Conhecer planos</button>
                  <button class="btn ghost compact mt-2" type="button" data-muscle-close>Continuar no catálogo</button>
                </div>
              `}
            </section>
          </div>
        ` : ""}
      </div>
    `;
  }

  function libraryCard(ex, isInPlan, user) {
    // V1.2.0 — sistema de mídia preparado: ordem imagem → vídeo → GIF → IA → fallback.
    const img = ex.media?.imageUrl || ex.imageUrl || null;
    const hasVideo = !!ex.media?.videoUrl;
    const locked = !canAccess(user, ex.level);
    const req = tierRequired(ex.level);
    const badge = locked
      ? `<span class="pill warn lib-lock" title="Disponível no plano ${req.toUpperCase()}">🔒 ${req.replace("_", "+").toUpperCase()}</span>`
      : "";
    const exId = ex.id || `wger-${ex.wgerId || ex.name}`;
    const details = detailedTargets(ex);
    return `
      <article class="library-card ${locked ? "is-locked" : ""}" data-lib-card="${escapeHtml(exId)}" data-lib-name="${escapeHtml(ex.name)}">
        ${img ? `
          <div class="thumb">
            <img src="${img}" alt="${escapeHtml(ex.name)}" loading="lazy">
            ${hasVideo ? `<span class="thumb-badge">▶ vídeo</span>` : ""}
          </div>` : `<div class="thumb thumb-empty" aria-hidden="true">${initialsForExercise(ex.name)}</div>`}
        <div class="info">
          <h3>${isInPlan ? "⭐ " : ""}${escapeHtml(ex.name)} ${badge}</h3>
          <div class="row-tight">
            ${ex.group ? UI.pill(ex.group, "brand") : ""}
            ${ex.equipment ? UI.pill(ex.equipment) : ""}
            ${ex.level ? UI.pill(normalizeLevel(ex.level), "info") : ""}
          </div>
          ${details.length ? `
            <div class="row-tight muscle-detail">
              ${details.map((m) => `<span class="pill outline t-small">${escapeHtml(m)}</span>`).join("")}
            </div>` : ""}
          <p class="desc">${escapeHtml((ex.instructions || "").slice(0, 120))}${(ex.instructions || "").length > 120 ? "..." : ""}</p>
        </div>
      </article>
    `;
  }

  function initialsForExercise(name) {
    return String(name || "?").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  }

  // ---------- Modal de detalhes (V1.2.0 — mídia + músculos detalhados) ----------
  function openDetail(ex, user) {
    const locked = !canAccess(user, ex.level);
    const req = tierRequired(ex.level);
    const muscles = detailedTargets(ex);
    const img = ex.media?.imageUrl || ex.imageUrl || null;
    const video = ex.media?.videoUrl || null;
    const host = document.querySelector("#lib-detail-modal") || (() => {
      const el = document.createElement("div");
      el.id = "lib-detail-modal";
      document.body.appendChild(el);
      return el;
    })();
    host.className = "forja-modal";
    host.innerHTML = `
      <div class="forja-modal-backdrop" data-close></div>
      <div class="forja-modal-card" role="dialog" aria-modal="true" aria-labelledby="lib-detail-title">
        <header class="row-between">
          <div>
            <p class="t-eyebrow">Detalhes</p>
            <h2 class="t-h2" id="lib-detail-title">${escapeHtml(ex.name)}</h2>
          </div>
          <button class="btn ghost compact" data-close aria-label="Fechar">✕</button>
        </header>

        ${video || img ? `
          <div class="ex-media mt-4" style="margin-left:0;margin-right:0">
            ${video ? `<video src="${video}" controls playsinline muted loop preload="metadata"></video>`
                    : `<img src="${img}" alt="${escapeHtml(ex.name)}" loading="lazy">`}
          </div>` : ""}

        <div class="row mt-3">
          ${ex.group ? UI.pill(ex.group, "brand") : ""}
          ${ex.equipment ? UI.pill(ex.equipment) : ""}
          ${ex.level ? UI.pill(normalizeLevel(ex.level), "info") : ""}
          ${locked ? `<span class="pill warn">🔒 Requer ${req.replace("_","+").toUpperCase()}</span>` : ""}
        </div>

        <section class="mt-4">
          <h3 class="t-h3">Execução</h3>
          <p class="t-body t-muted">${escapeHtml(ex.instructions || "Sem instrução cadastrada ainda. Veja docs/EXERCISES.md para adicionar.")}</p>
        </section>

        ${muscles.length ? `
          <section class="mt-4">
            <h3 class="t-h3">Músculos trabalhados</h3>
            <div class="row-tight mt-2">${muscles.map((m) => UI.pill(escapeHtml(m), "brand")).join("")}</div>
          </section>` : ""}

        <section class="mt-4">
          <h3 class="t-h3">Erros comuns</h3>
          <ul class="t-body t-muted" style="padding-left:18px;line-height:1.6">
            <li>Amplitude incompleta — reduzir reps antes de reduzir amplitude.</li>
            <li>Pegada/posicionamento dos pés ou mãos instáveis.</li>
            <li>Velocidade excêntrica muito rápida (descida descontrolada).</li>
            <li>Compensação de lombar/ombro quando o músculo-alvo cansa.</li>
          </ul>
        </section>

        <section class="mt-4">
          <h3 class="t-h3">Dicas avançadas</h3>
          <ul class="t-body t-muted" style="padding-left:18px;line-height:1.6">
            <li>Pause 1–2s na fase excêntrica para aumentar estímulo.</li>
            <li>Use RPE 7–8 como teto na maior parte das séries; deixe RPE 9–10 para a última do exercício principal.</li>
            <li>Documente carga e reps a cada sessão — a sugestão de progresso usa esse histórico.</li>
          </ul>
        </section>

        <section class="mt-4">
          <h3 class="t-h3">Observações</h3>
          <p class="t-small t-muted">Adapte amplitude e carga à sua mobilidade. Em caso de dor articular persistente, suspenda o movimento e consulte um profissional.</p>
        </section>

        ${locked ? `
          <div class="card mt-4" style="background:rgba(245,158,11,.08);border-color:rgba(245,158,11,.3)">
            <p class="t-body"><strong>Exercício premium.</strong> Disponível para usuários <strong>${req.replace("_","+").toUpperCase()}</strong>.</p>
            <button class="btn primary mt-3" data-cta-upgrade>Ver planos</button>
          </div>` : ""}
      </div>
    `;

    function close() {
      host.classList.remove("open");
      setTimeout(() => { host.innerHTML = ""; }, 150);
      Forja.store.state.libraryDetailId = null;
    }
    host.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", close));
    host.querySelector("[data-cta-upgrade]")?.addEventListener("click", () => { close(); Forja.router.go("billing"); });
    requestAnimationFrame(() => host.classList.add("open"));
  }

  function bind(user) {
    const input = document.querySelector("#lib-search");
    const planNames = new Set(
      (user?.activePlan?.days || []).flatMap((d) => d.exercises.map((e) => e.name))
    );

    function repaint() {
      const query = Forja.store.state.libraryQuery || "";
      const selectedGroups = getSelectedGroups();
      const selectedLevels = getSelectedLevels();
      const selectedMuscles = selectedMuscleTargets();
      const all = applyFilters(query, selectedGroups, selectedLevels)
        .filter((ex) => selectedMuscles.length === 0 || selectedMuscles.some((key) => matchesMuscleTarget(ex, key)));
      Forja.store.state.libraryPage = 1;
      const slice = all.slice(0, PER_PAGE);
      const gridEl = document.querySelector(".library-grid");
      const countEl = document.querySelector("[data-lib-count]");
      if (countEl) countEl.textContent = `${all.length} resultado${all.length === 1 ? "" : "s"}`;
      if (gridEl) {
        gridEl.innerHTML = slice.length
          ? slice.map((ex) => libraryCard(ex, planNames.has(ex.name), user)).join("")
          : `<div class="empty" style="grid-column:1/-1"><span class="icon">🔍</span><h3 class="t-h3">Nada encontrado</h3><p class="t-body t-muted mt-2">Tente outro termo ou remova um filtro.</p></div>`;
      }
      const badge = document.querySelector(".lib-filter-toggle .filter-badge");
      const total = selectedGroups.size + selectedLevels.size;
      const tog = document.querySelector(".lib-filter-toggle");
      if (tog) {
        if (total > 0 && !badge) tog.insertAdjacentHTML("beforeend", `<span class="filter-badge">${total}</span>`);
        else if (total > 0 && badge) badge.textContent = String(total);
        else if (total === 0 && badge) badge.remove();
      }
      bindCardClicks(user);
      const pager = document.querySelector(".paginator");
      if (pager) {
        const totalPages = Math.max(1, Math.ceil(all.length / PER_PAGE));
        const currentPage = Math.min(Number(Forja.store.state.libraryPage || 1), totalPages);
        const buttons = pager.querySelectorAll("[data-page]");
        if (buttons[0]) {
          buttons[0].dataset.page = String(currentPage - 1);
          buttons[0].disabled = currentPage <= 1;
        }
        if (buttons[1]) {
          buttons[1].dataset.page = String(currentPage + 1);
          buttons[1].disabled = currentPage >= totalPages;
        }
        const pageLabel = pager.querySelector(".pill");
        if (pageLabel) pageLabel.textContent = `${currentPage} / ${totalPages}`;
        pager.hidden = totalPages <= 1;
      }
    }

    let debounce = null;
    input?.addEventListener("input", (e) => {
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        Forja.store.state.libraryQuery = e.target.value.trim();
        repaint();
      }, 80);
    });

    // V1.2.0 — toggle filtros (acordeão)
    document.querySelector("[data-lib-toggle-filters]")?.addEventListener("click", () => {
      const panel = document.querySelector("[data-lib-filters]");
      const open = !panel.classList.contains("open");
      panel.classList.toggle("open", open);
      Forja.store.state.libraryFiltersOpen = open;
      document.querySelector("[data-lib-toggle-filters]").classList.toggle("active", open);
    });

    // V1.2.0 — chips de grupo (múltipla seleção)
    document.querySelectorAll("[data-lib-group-multi]").forEach((b) => {
      b.addEventListener("click", () => {
        const g = b.dataset.libGroupMulti;
        const set = getSelectedGroups();
        if (set.has(g)) set.delete(g); else set.add(g);
        b.classList.toggle("selected");
        repaint();
      });
    });
    document.querySelectorAll("[data-lib-level]").forEach((b) => {
      b.addEventListener("click", () => {
        const l = b.dataset.libLevel;
        const set = getSelectedLevels();
        if (set.has(l)) set.delete(l); else set.add(l);
        b.classList.toggle("selected");
        repaint();
      });
    });
    document.querySelector("[data-lib-clear]")?.addEventListener("click", () => {
      getSelectedGroups().clear();
      getSelectedLevels().clear();
      document.querySelectorAll(".chip-multi.selected").forEach((el) => el.classList.remove("selected"));
      repaint();
      document.querySelector("[data-lib-clear]")?.remove();
    });

    document.querySelector("[data-muscle-open]")?.addEventListener("click", () => {
      Forja.store.state.libraryMuscleDraft = [...selectedMuscleTargets()];
      Forja.store.state.libraryMuscleView = "front";
      Forja.store.state.libraryChooserOpen = true;
      Forja.ui.refreshCurrentRoute();
    });
    const closeMuscleSheet = () => {
      Forja.store.state.libraryChooserOpen = false;
      Forja.store.state.libraryMuscleDraft = null;
      Forja.store.state.libraryFocusConfirmed = true;
      if (muscleSheetKeyHandler) document.removeEventListener("keydown", muscleSheetKeyHandler);
      muscleSheetKeyHandler = null;
      Forja.ui.refreshCurrentRoute();
    };
    document.querySelectorAll("[data-muscle-close]").forEach((button) => button.addEventListener("click", closeMuscleSheet));
    document.querySelector("[data-muscle-backdrop]")?.addEventListener("click", (event) => {
      if (event.target === event.currentTarget) closeMuscleSheet();
    });
    document.querySelector("[data-muscle-plans]")?.addEventListener("click", () => {
      Forja.store.state.libraryChooserOpen = false;
      Forja.store.state.libraryMuscleDraft = null;
      Forja.router.go("billing");
    });
    document.querySelectorAll("[data-muscle-view][type=button]").forEach((button) => {
      button.addEventListener("click", () => {
        Forja.store.state.libraryMuscleView = button.dataset.muscleView;
        Forja.ui.refreshCurrentRoute();
      });
    });
    const toggleDraftMuscle = (key) => {
      if (!MUSCLE_TARGETS.some((target) => target.key === key)) return;
      const selected = muscleDraftTargets();
      Forja.store.state.libraryMuscleDraft = selected.includes(key)
        ? selected.filter((value) => value !== key)
        : [...selected, key];
      Forja.ui.refreshCurrentRoute();
    };
    document.querySelectorAll("[data-muscle-target]").forEach((button) => {
      button.addEventListener("click", () => toggleDraftMuscle(button.dataset.muscleTarget));
    });
    document.querySelectorAll(".muscle-sheet [data-muscle-region]").forEach((region) => {
      region.addEventListener("click", () => toggleDraftMuscle(region.dataset.muscleRegion));
      region.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        toggleDraftMuscle(region.dataset.muscleRegion);
      });
    });
    document.querySelector("[data-muscle-clear]")?.addEventListener("click", () => {
      Forja.store.state.libraryMuscleDraft = [];
      Forja.ui.refreshCurrentRoute();
    });
    document.querySelector("[data-muscle-save]")?.addEventListener("click", () => {
      Forja.store.state.libraryMuscleTargets = [...muscleDraftTargets()];
      Forja.store.state.libraryMuscleDraft = null;
      Forja.store.state.libraryChooserOpen = false;
      Forja.store.state.libraryFocusConfirmed = true;
      Forja.store.state.libraryPage = 1;
      if (muscleSheetKeyHandler) document.removeEventListener("keydown", muscleSheetKeyHandler);
      muscleSheetKeyHandler = null;
      Forja.ui.refreshCurrentRoute();
    });
    if (document.querySelector(".muscle-sheet")) {
      if (muscleSheetKeyHandler) document.removeEventListener("keydown", muscleSheetKeyHandler);
      muscleSheetKeyHandler = (event) => {
        if (event.key === "Escape") closeMuscleSheet();
      };
      document.addEventListener("keydown", muscleSheetKeyHandler);
      requestAnimationFrame(() => document.querySelector(".muscle-sheet [data-muscle-close]")?.focus());
    }

    document.querySelectorAll("[data-page]").forEach((b) => {
      b.addEventListener("click", () => {
        Forja.store.set({ libraryPage: Number(b.dataset.page) });
        Forja.ui.refreshCurrentRoute();
      });
    });

    bindCardClicks(user);
  }

  function bindCardClicks(user) {
    document.querySelectorAll("[data-lib-card]").forEach((card) => {
      if (card.dataset.bound === "1") return;
      card.dataset.bound = "1";
      card.addEventListener("click", () => {
        const name = card.dataset.libName;
        const all = Forja.workoutEngine.searchExercises("");
        const ex = all.find((x) => x.name === name);
        if (!ex) return;
        Forja.store.state.libraryDetailId = card.dataset.libCard;
        openDetail(ex, user);
      });
    });
  }

  Forja.screens = Forja.screens || {};
  Forja.screens.library = { view, bind, avatarForExercise, muscleInfoForExercise };
})(window);
