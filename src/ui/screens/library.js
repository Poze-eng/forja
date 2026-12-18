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
  const MUSCLE_TARGETS = [
    { key: "chest", label: "Peito", needles: ["peitoral", "chest", "pectoralis"] },
    { key: "back", label: "Costas", needles: ["latíssimo", "romboide", "trapézio", "lombar", "costas", "back", "latissimus", "trapezius"] },
    { key: "shoulders", label: "Ombros", needles: ["deltoide", "shoulder", "deltoid"] },
    { key: "biceps", label: "Bíceps", needles: ["bíceps", "biceps", "braquial", "brachialis", "braquiorradial"] },
    { key: "triceps", label: "Tríceps", needles: ["tríceps", "triceps"] },
    { key: "quads", label: "Quadríceps", needles: ["quadríceps", "quadriceps"] },
    { key: "hamstrings", label: "Posterior de coxa", needles: ["posterior de coxa", "hamstring"] },
    { key: "glutes", label: "Glúteos", needles: ["glúteo", "glute"] },
    { key: "calves", label: "Panturrilhas", needles: ["panturrilha", "calf", "calves"] },
    { key: "abs", label: "Abdômen", needles: ["abdominal", "abdomen", "obliqu", "transverso"] },
  ];

  function selectedMuscleTargets() {
    const value = Forja.store.state.libraryMuscleTargets;
    return Array.isArray(value) ? value : [];
  }

  function matchesMuscleTarget(ex, key) {
    const target = MUSCLE_TARGETS.find((item) => item.key === key);
    if (!target) return false;
    const normalize = (value) => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const hay = normalize([...detailedTargets(ex), ex.group || "", ...(ex.muscles || [])].join(" "));
    return target.needles.some((needle) => hay.includes(normalize(needle)));
  }

  function avatarSvg(user, keys, label = "Mapa muscular") {
    const female = /femin/i.test(String(user?.profile?.sex || ""));
    const primary = keys[0] || "";
    const secondary = new Set(keys.slice(1));
    const fill = (key) => key === primary
      ? "var(--accent, #ff6b1a)"
      : secondary.has(key) ? "rgba(255,107,26,.48)" : "transparent";
    const base = "var(--bg-3, #34343b)";
    return `
      <svg class="forja-muscle-avatar ${female ? "is-female" : "is-male"}" viewBox="0 0 240 300" role="img" aria-label="${escapeHtml(label)}" focusable="false">
        <g class="muscle-figure" transform="translate(0 0)">
          <circle cx="72" cy="26" r="16" fill="${base}" />
          <path d="${female ? "M62 44 Q46 44 42 57 L34 102 Q32 113 43 115 L49 83 L48 128 Q72 141 96 128 L95 83 L101 115 Q112 113 110 102 L102 57 Q98 44 82 44 Z" : "M57 44 Q42 43 34 55 L24 96 Q21 108 34 112 L43 80 L43 130 Q72 140 101 130 L101 80 L110 112 Q123 108 120 96 L110 55 Q102 43 87 44 Z"}" fill="${base}" />
          <path d="M51 128 Q72 139 93 128 L99 178 Q93 187 84 184 L72 166 L60 184 Q51 187 45 178 Z" fill="${base}" />
          <path d="${female ? "M47 179 Q59 184 71 179 L67 237 L61 288 L47 288 L50 239 L42 190 Z" : "M45 179 Q58 184 72 179 L68 237 L63 288 L48 288 L50 239 L39 190 Z"}" fill="${base}" />
          <path d="${female ? "M73 179 Q85 184 97 179 L102 190 L94 239 L97 288 L82 288 L77 237 Z" : "M73 179 Q86 184 99 179 L105 190 L94 239 L97 288 L82 288 L77 237 Z"}" fill="${base}" />
          <ellipse cx="53" cy="59" rx="10" ry="13" fill="${fill("shoulders")}" />
          <ellipse cx="91" cy="59" rx="10" ry="13" fill="${fill("shoulders")}" />
          <ellipse cx="67" cy="69" rx="10" ry="13" fill="${fill("chest")}" />
          <ellipse cx="78" cy="69" rx="10" ry="13" fill="${fill("chest")}" />
          <ellipse cx="36" cy="91" rx="7" ry="20" fill="${fill("biceps")}" />
          <ellipse cx="108" cy="91" rx="7" ry="20" fill="${fill("biceps")}" />
          <ellipse cx="34" cy="111" rx="6" ry="14" fill="${fill("triceps")}" />
          <ellipse cx="110" cy="111" rx="6" ry="14" fill="${fill("triceps")}" />
          <path d="M57 80 Q72 86 87 80 L85 112 Q72 121 59 112 Z" fill="${fill("abs")}" />
          <path d="M48 137 Q60 145 71 141 L67 179 L51 184 L43 158 Z" fill="${fill("glutes")}" />
          <path d="M73 141 Q84 145 96 137 L101 158 L93 184 L77 179 Z" fill="${fill("glutes")}" />
          <path d="M46 187 L68 186 L63 234 L49 234 Z" fill="${fill("quads")}" />
          <path d="M76 186 L98 187 L94 234 L79 234 Z" fill="${fill("quads")}" />
          <path d="M49 235 L63 235 L60 271 L48 271 Z" fill="${fill("hamstrings")}" opacity=".65" />
          <path d="M79 235 L94 235 L97 271 L84 271 Z" fill="${fill("hamstrings")}" opacity=".65" />
          <ellipse cx="54" cy="279" rx="9" ry="8" fill="${fill("calves")}" />
          <ellipse cx="90" cy="279" rx="9" ry="8" fill="${fill("calves")}" />
          <path d="M132 44 Q151 43 159 55 L169 96 Q172 108 159 112 L150 80 L150 130 Q180 140 207 130 L207 80 L216 112 Q229 108 226 96 L216 55 Q208 43 189 44 Z" fill="${base}" />
          <path d="M150 130 Q180 141 207 130 L212 178 Q204 187 192 184 L180 166 L164 184 Q152 187 147 178 Z" fill="${base}" />
          <path d="M157 56 Q180 67 207 56 L205 111 Q180 122 154 111 Z" fill="${fill("back")}" />
          <path d="M158 138 Q180 146 204 138 L211 166 L197 183 L180 170 L162 183 L147 166 Z" fill="${fill("glutes")}" />
          <path d="M151 187 L174 186 L169 234 L153 234 Z" fill="${fill("hamstrings")}" opacity=".65" />
          <path d="M185 186 L208 187 L204 234 L188 234 Z" fill="${fill("hamstrings")}" opacity=".65" />
          <path d="M153 235 L169 235 L166 271 L151 271 Z" fill="${fill("calves")}" opacity=".65" />
          <path d="M188 235 L204 235 L207 271 L192 271 Z" fill="${fill("calves")}" opacity=".65" />
        </g>
      </svg>
    `;
  }

  function avatarForExercise(ex, user) {
    const targets = MUSCLE_TARGETS.filter((target) => matchesMuscleTarget(ex, target.key)).map((target) => target.key);
    if (!targets.length) {
      const group = String(ex.group || "").toLocaleLowerCase("pt-BR");
      if (/peito/.test(group)) targets.push("chest");
      else if (/costas/.test(group)) targets.push("back");
      else if (/perna/.test(group)) targets.push("quads", "hamstrings");
      else if (/braço/.test(group)) targets.push("biceps", "triceps");
    }
    return avatarSvg(user, targets.slice(0, 3), `Músculos trabalhados em ${ex.name}`);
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
  const MUSCLE_DETAIL = {
    "Peitoral superior":    ["inclinad", "incline"],
    "Peitoral médio":       ["supino reto", "bench press", "crucifixo", "fly"],
    "Peitoral inferior":    ["declinad", "decline", "dip", "mergulho"],
    "Deltoide anterior":    ["desenvolvimento", "shoulder press", "front raise", "elevação frontal"],
    "Deltoide lateral":     ["elevação lateral", "lateral raise"],
    "Deltoide posterior":   ["crucifixo invertido", "face pull", "reverse fly", "rear delt"],
    "Trapézio":             ["encolhimento", "shrug", "trapezi"],
    "Romboides":            ["remada baixa", "low row", "remada cavalinho"],
    "Latíssimo":            ["puxada", "pull", "lat", "barra fixa"],
    "Lombar":               ["levantamento terra", "deadlift", "extensão lombar", "hyperextension", "good morning"],
    "Bíceps":               ["rosca direta", "biceps curl", "rosca alternada"],
    "Braquial":             ["rosca martelo", "hammer", "rosca scott"],
    "Braquiorradial":       ["rosca martelo", "hammer", "rosca inversa"],
    "Tríceps":              ["tríceps", "triceps", "pulley", "pushdown", "francês"],
    "Antebraço":            ["rosca punho", "wrist curl", "antebraço"],
    "Reto abdominal":       ["abdominal", "crunch", "sit-up", "abs"],
    "Oblíquos":             ["oblíqu", "rotação", "russian twist", "wood chop"],
    "Transverso abdominal": ["prancha", "plank", "vacuum", "hollow"],
    "Quadríceps":           ["agachamento", "squat", "leg press", "afundo", "lunge", "extensão de pern"],
    "Posterior de coxa":    ["stiff", "romeno", "romanian", "leg curl", "flexão de pern", "good morning"],
    "Glúteo máximo":        ["hip thrust", "agachamento", "ponte", "kick back"],
    "Glúteo médio":         ["abdução", "abductor", "elevação lateral de quadril"],
    "Panturrilha":          ["panturrilha", "calf"],
    "Adutores":             ["adução", "adductor"],
    "Abdutores":            ["abdução", "abductor"],
  };

  function detailedTargets(ex) {
    const hay = [ex.name, ...(ex.aliases || []), ex.group, ex.instructions || ""]
      .map((x) => String(x || "").toLowerCase()).join(" | ");
    const out = [];
    Object.entries(MUSCLE_DETAIL).forEach(([target, kws]) => {
      if (kws.some((k) => hay.includes(k.toLowerCase()))) out.push(target);
    });
    // Fallback: usa grupo amplo se nada bateu
    if (!out.length && ex.group) out.push(ex.group);
    return out.slice(0, 4); // máximo 4 para não poluir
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
                <p class="t-small t-muted mt-2">Selecione uma ou mais regiões. A cor forte indica o foco principal; a mais suave, regiões complementares.</p>
                <div class="muscle-sheet-content">
                  <div class="muscle-map-preview">${avatarSvg(user, selectedMuscles, "Mapa frontal e posterior dos músculos selecionados")}
                    <div class="muscle-map-legend"><span><i class="primary"></i>Foco</span><span><i class="secondary"></i>Complementar</span></div>
                  </div>
                  <div class="muscle-target-list">
                    ${MUSCLE_TARGETS.map((target) => `
                      <button type="button" class="muscle-target-chip ${selectedMuscles.includes(target.key) ? "selected" : ""}"
                        data-muscle-target="${target.key}" aria-pressed="${selectedMuscles.includes(target.key)}">
                        <span>${escapeHtml(target.label)}</span><span aria-hidden="true">${selectedMuscles.includes(target.key) ? "✓" : "+"}</span>
                      </button>`).join("")}
                  </div>
                </div>
                <div class="row muscle-sheet-actions">
                  <button class="btn primary" type="button" data-muscle-save>Salvar foco e ver exercícios</button>
                  <button class="btn ghost compact" type="button" data-muscle-clear>Limpar</button>
                </div>
              ` : `
                <div class="muscle-sheet-paywall">
                  <div class="muscle-map-preview">${avatarSvg(user, [], "Mapa muscular")}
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
      Forja.store.state.libraryChooserOpen = true;
      Forja.ui.refreshCurrentRoute();
    });
    const closeMuscleSheet = () => {
      Forja.store.state.libraryChooserOpen = false;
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
      Forja.router.go("billing");
    });
    document.querySelectorAll("[data-muscle-target]").forEach((button) => {
      button.addEventListener("click", () => {
        const key = button.dataset.muscleTarget;
        const selected = selectedMuscleTargets();
        Forja.store.state.libraryMuscleTargets = selected.includes(key)
          ? selected.filter((value) => value !== key)
          : [...selected, key];
        Forja.ui.refreshCurrentRoute();
      });
    });
    document.querySelector("[data-muscle-clear]")?.addEventListener("click", () => {
      Forja.store.state.libraryMuscleTargets = [];
      Forja.ui.refreshCurrentRoute();
    });
    document.querySelector("[data-muscle-save]")?.addEventListener("click", () => {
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
  Forja.screens.library = { view, bind, avatarForExercise };
})(window);
