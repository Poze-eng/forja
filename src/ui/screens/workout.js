/* ============================================================
   FORJA — Tela de Treino (workout)
   Cards colapsáveis, timer flutuante, registro fluido.
   ============================================================ */
(function attachWorkoutScreen(global) {
  const Forja = global.Forja || (global.Forja = {});
  const { escapeHtml, toast, formatTime } = Forja.utils;
  const UI = Forja.uiKit;

  // ---------- Estado local (não no store, pra evitar re-render) ----------
  let restIntervalId = null;
  let workoutIntervalId = null;
  let expandedExerciseId = null;
  let restSeconds = 0;
  let restDeadline = 0;
  let restOwner = null;
  let pendingExerciseId = null;
  // V1.2.2-RC1: flag de descanso ativo bloqueia a proxima serie ate fim do descanso ou pular.
  let restActive = false;
  // V1.2.0 — Proteção do cronômetro (treino esquecido aberto)
  // Timeout máximo de treino ativo: 3 horas. Após isso, lembrete e auto-pausa.
  let timeoutWarningShown = false;
  const WORKOUT_MAX_MINUTES = 180; // 3h
  const WORKOUT_WARN_MINUTES = 120; // 2h
  // V1.2.0 — Cooldown de treino: aviso (não bloqueio) quando < 12h do último.
  const COOLDOWN_HOURS = 12;
  const PENDING_PREFIX = "forja:workout-completion:";
  const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  function atomicCompletionEnabled() {
    return Forja.runtimeMode === "supabase" && global.ForjaConfig?.supabase?.atomicWorkoutCompletion === true;
  }

  function pendingCompletion(user) {
    if (!atomicCompletionEnabled()) return null;
    try {
      if (!user?.id) throw new Error("Conta sem identificador.");
      const prefix = `${PENDING_PREFIX}${user.id}:`;
      const key = Object.keys(global.localStorage).filter((item) => item.startsWith(prefix)).sort()[0];
      if (!key) return null;
      const pending = JSON.parse(global.localStorage.getItem(key));
      if (pending?.version !== 1 || pending.userId !== user.id || !UUID_PATTERN.test(pending.session?.id || "") ||
          key !== `${prefix}${pending.session.id}` || !pending.expectedPlan || !pending.completedPlan ||
          !Array.isArray(pending.session.sets) || !pending.session.sets.length ||
          typeof pending.session.dayName !== "string" || !Number.isFinite(pending.session.durationSec) ||
          !Number.isFinite(pending.session.xp) || !Number.isFinite(Date.parse(pending.session.finishedAt)) ||
          !Array.isArray(pending.summary?.sets) || !Number.isFinite(pending.summary.totalVolume) ||
          !Number.isFinite(pending.summary.xp) || !Array.isArray(pending.newlyUnlocked) ||
          !Number.isInteger(pending.streak) || typeof pending.keepStreak !== "boolean") {
        throw new Error("Dados pendentes inválidos.");
      }
      return { key, pending };
    } catch (error) {
      console.error("[FORJA workout] Não foi possível consultar a finalização pendente.", error);
      return { error: true };
    }
  }

  function savePendingCompletion(pending) {
    if (!UUID_PATTERN.test(pending.session.id || "")) {
      throw new Error("Este navegador não pode gerar o identificador necessário para finalizar o treino.");
    }
    const key = `${PENDING_PREFIX}${pending.userId}:${pending.session.id}`;
    const value = JSON.stringify(pending);
    global.localStorage.setItem(key, value);
    if (global.localStorage.getItem(key) !== value) throw new Error("Não foi possível guardar a confirmação pendente.");
    return { key, pending };
  }

  function pendingCompletionView(entry) {
    return `
      <div class="page">
        <p class="t-eyebrow">Treino</p>
        <h1 class="t-h1">Finalização pendente</h1>
        <p class="notice warn mt-3" role="status">${entry.error
          ? "Não foi possível ler a finalização pendente neste dispositivo. Não inicie outro treino; entre em contato com o suporte."
          : "Confirme o treino antes de iniciar outro. A confirmação pode ser repetida sem registrar a sessão duas vezes."}</p>
        ${entry.error ? "" : `<button class="btn primary mt-4" id="wo-retry-finish" type="button">Confirmar treino</button>`}
      </div>
    `;
  }

  function hasRemainingWeeklyQuota(user) {
    const email = String(user?.email || "").trim().toLowerCase();
    if (user?.role === "admin" ||
      (global.ForjaConfig?.admins || []).some((allowed) => String(allowed).trim().toLowerCase() === email)) return true;
    if (user?.tier && user.tier !== "free") return true;
    const status = Forja.store.state.quotaStatus;
    if (status?.isExempt) return true;
    if (status && status.tier === "free" && Number.isFinite(Number(status.workoutsRemaining))) {
      return Number(status.workoutsRemaining) > 0;
    }
    const weekStart = new Date();
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
    const used = (Forja.store.state.sessions || []).filter((session) =>
      session.email === user?.email && new Date(session.finishedAt) >= weekStart
    ).length;
    const limit = Number(global.ForjaConfig?.tiers?.free?.maxWorkoutsPerWeek ?? 4);
    return used < limit;
  }

  // ---------- View ----------
  function view(user) {
    const pending = pendingCompletion(user);
    if (pending) return pendingCompletionView(pending);
    if (!user.activePlan?.days?.length) {
      return `
        <div class="page">
          ${UI.emptyState({
            icon: "📋",
            title: "Sem plano ativo",
            body: "Vá em Conta para gerar seu primeiro plano personalizado.",
            action: `<button class="btn primary mt-4" id="wo-goto-settings">Ir para Conta</button>`,
          })}
        </div>
      `;
    }

    const selected = Number(Forja.store.state.selectedWorkoutDay || 0);
    if (!Forja.store.state.activeWorkoutStartedAt && Forja.workoutEngine.isPlanDayLocked(user, selected)) {
      const lockedDay = user.activePlan.days[selected];
      return `
        <div class="page">
          <p class="t-eyebrow">Plano ativo</p>
          <h1 class="t-h1">Um próximo passo para sua rotina</h1>
          <p class="t-body t-muted mt-2">Este dia adicional faz parte do seu plano completo. O FREE inclui até ${Forja.workoutEngine.includedPlanDayCount(user)} treinos por semana.</p>
          <section class="card mt-5 plan-upsell-preview">
            <div class="plan-day-blurred" aria-hidden="true">
              <h2 class="t-h2">${escapeHtml(lockedDay.name)}</h2>
              <p class="t-small mt-2">${escapeHtml((lockedDay.focus || []).join(" · "))}</p>
              <p class="t-small mt-2">${lockedDay.exercises.length} exercícios · sessão personalizada</p>
            </div>
            <p class="t-small t-muted mt-4">Seu plano atual continua disponível. Explore os planos quando quiser liberar os dias adicionais.</p>
            <button class="btn primary mt-4" id="wo-upgrade">Conhecer planos</button>
          </section>
          <button class="btn ghost mt-3" id="wo-home">Voltar ao início</button>
        </div>
      `;
    }
    const day = user.activePlan.days[selected] || user.activePlan.days[0];
    // V1.2.0 — BUG 02 FIX: percentual baseado em SÉRIES LOGADAS / TOTAL DE SÉRIES PLANEJADAS.
    // Antes, contávamos exercícios completos / total — o que dava saltos (1 série de 1 ex = 100% daquele ex).
    // Agora a granularidade é por série, refletindo evolução real (0 = vermelho, 1-99 = laranja, 100 = verde).
    const totalEx = day.exercises.length;
    const completedExercises = day.exercises.filter((ex) => (ex.logged || []).length >= ex.sets).length;
    const totalSetsPlanned = day.exercises.reduce((sum, ex) => sum + (Number(ex.sets) || 0), 0);
    const totalSetsLogged  = day.exercises.reduce((sum, ex) => sum + ((ex.logged || []).length), 0);
    const completedPct = totalSetsPlanned > 0
      ? Math.round((totalSetsLogged / totalSetsPlanned) * 100)
      : 0;
    const isStarted = !!Forja.store.state.activeWorkoutStartedAt;
    const isPaused = !!Forja.store.state.activeWorkoutPausedAt;
    const hasQuota = hasRemainingWeeklyQuota(user);
    // V1.2.0 — Cooldown: status informativo (sem bloquear). Recomendação Opção B da Spec.
    const cooldown = computeCooldown(user);
    const skippedIds = skippedWorkoutExerciseIds(day);
    const activeExerciseIndex = getActiveExerciseIndex(day);

    // First exercise não-completo é o "ativo" por padrão
    if (!expandedExerciseId) {
      const next = day.exercises[activeExerciseIndex] || day.exercises.find((ex) => (ex.logged || []).length < ex.sets);
      expandedExerciseId = next?.id || day.exercises[0]?.id || null;
    }

    // V1.2.0 — Classe do percentual (verde/laranja/vermelho)
    // V1.2.1-beta.1 — unifica via helper Forja.utils.pctClass (0/30/75).
    const pctClass = (Forja.utils?.pctClass?.(completedPct))
      || (completedPct >= 75 ? "is-green" : completedPct >= 30 ? "is-amber" : "is-red");

    return `
      <div class="page" data-workout-locked="${isStarted ? "false" : "true"}">
        ${cooldown.show ? `
          <div class="notice warn cooldown-notice mt-2" role="status" data-cooldown-notice>
            <button class="cooldown-toggle" type="button" data-cooldown-toggle aria-label="Recolher">−</button>
            <span class="cooldown-collapsed-label">⚠ Cooldown ativo · ${cooldown.remaining}h restantes</span>
            <strong>⚠ Cooldown ativo:</strong> seu último treino foi há ${cooldown.hoursAgo}h.
            Você pode treinar, mas <strong>XP, streak e progresso ficam pausados</strong> por mais ${cooldown.remaining}h
            para preservar recuperação.
          </div>` : ""}

        <!-- HERO do treino -->
        <section class="workout-hero">
          <p class="t-eyebrow">Treino ativo</p>
          <h1 class="day-name">${escapeHtml(day.name)}</h1>
          <div class="row focus-row">
            ${(day.focus || []).map((f) => UI.pill(f, "brand")).join("")}
          </div>

          <div class="workout-meta">
            <div class="mini"><strong id="wo-timer">${isStarted ? formatTime(workoutElapsedSeconds()) : "—"}</strong><span>${isPaused ? "Pausado" : isStarted ? "Duração" : "Não iniciado"}</span></div>
            <div class="mini"><strong>${completedExercises}/${totalEx}</strong><span>Exercícios</span></div>
            <div class="mini"><strong class="pct ${pctClass}">${completedPct}%</strong><span>Concluído</span></div>
          </div>
          <div class="progress thin mt-4 ${pctClass}"><div class="bar" style="width:${completedPct}%"></div></div>
        </section>

        ${!isStarted ? `
          <div class="workout-locked-banner" role="note">
            Inicie o treino antes de registrar séries. O cronômetro começa ao iniciar.
          </div>
        ` : ""}
        ${isPaused ? `<div class="notice warn mt-3" role="status">Treino pausado. Retome para registrar séries ou pular exercícios.</div>` : ""}
        ${!isStarted && !hasQuota ? `
          <div class="notice warn mt-3" role="status">
            Você já usou os treinos incluídos nesta semana. Seu plano e histórico continuam disponíveis.
          </div>
        ` : ""}

        <!-- Seletor de dia (chips horizontais) -->
        <div class="day-tabs">
          ${user.activePlan.days
            .map((d, i) => {
              const done = (d.exercises || []).every((ex) => (ex.logged || []).length >= ex.sets);
              const active = i === selected;
              // V1.2.2-RC2 — Nomenclatura padrao de academia: "DIA N".
              // Apenas o ROTULO visual muda; ids/chaves/historico intactos.
              // Nome personalizado do dia (ex.: "Empurrar") e preservado.
              return `
                <button class="day-tab ${active ? "active" : ""} ${done ? "done" : ""}" data-day="${i}">
                  <span class="small">DIA ${i + 1}</span>
                  <span class="name">${escapeHtml(d.name.replace(/^Treino\s+/, ""))}</span>
                </button>`;
            })
            .join("")}
        </div>

        <!-- Lista de exercícios (cards colapsáveis) -->
        <section class="stack mt-5">
          ${day.exercises.map((ex, i) => exerciseCard(ex, i, user, activeExerciseIndex, skippedIds)).join("")}
        </section>

        <!-- Botão de iniciar / finalizar (sticky no rodapé) -->
        <div class="finish-bar mt-7">
          ${isStarted
            ? `<div class="workout-actions">
                <button class="btn ghost large" id="wo-pause" type="button">${isPaused ? "Retomar treino" : "Pausar treino"}</button>
                <button class="btn primary large" id="wo-finish">${escapeHtml(Forja.t ? Forja.t("workout.finish", "Finalizar treino") : "Finalizar treino")}</button>
              </div>`
            : hasQuota
              ? `<button class="btn success large full" id="wo-start">${escapeHtml(Forja.t ? Forja.t("workout.start", "▶ Iniciar treino") : "▶ Iniciar treino")}</button>`
              : `<button class="btn ghost large full" id="wo-upgrade" type="button">Conhecer planos</button>`}
        </div>
      </div>

    `;
  }

  function exerciseCard(ex, idx, user, activeIndex, skippedIds) {
    const logged = ex.logged || [];
    const done = logged.length >= ex.sets;
    const skipped = skippedIds.includes(ex.id);
    const locked = !done && !skipped && activeIndex >= 0 && idx !== activeIndex;
    const isExpanded = expandedExerciseId === ex.id;
    const setsArray = Array.from({ length: ex.sets }).map((_, i) => logged[i] || null);
    const suggestion = Forja.store.state.suggestionMap?.[ex.id];
    const hasMedia = ex.media?.imageUrl || ex.media?.videoUrl;
    const muscleInfo = Forja.screens.library?.muscleInfoForExercise?.(ex) || { primary: [], secondary: [] };
    const muscleLabel = (key) => Forja.muscleAvatar?.targets?.find((target) => target.key === key)?.label;
    const primaryMuscles = muscleInfo.primary.map(muscleLabel).filter(Boolean);
    const secondaryMuscles = muscleInfo.secondary.map(muscleLabel).filter(Boolean);
    // V1.1.1 — Círculo de progresso por exercício (P1 da Spec)
    const pct = ex.sets > 0 ? Math.round((logged.length / ex.sets) * 100) : 0;

    return `
      <article class="ex-card ${done ? "done" : ""} ${locked ? "is-locked" : ""} ${skipped ? "is-skipped" : ""} ${isExpanded && !locked ? "expanded" : ""}" data-ex="${ex.id}">
        <header class="ex-head" data-toggle="${ex.id}" ${locked ? 'aria-disabled="true"' : ""}>
          ${progressRing(pct, logged.length, ex.sets)}
          <div class="title">
            <h3>${escapeHtml(ex.name)}</h3>
            <p class="meta">${locked ? "🔒 Próximo exercício" : `${ex.sets} séries · ${escapeHtml(ex.reps)} reps · ${ex.rest}s descanso`}</p>
          </div>
          <span class="chevron">⌄</span>
        </header>

        <div class="ex-body">
          ${locked ? `<p class="ex-locked-message">Conclua ou pule o exercício atual para liberar este movimento.</p>` : skipped
            ? `<p class="ex-locked-message">Exercício pulado nesta sessão.</p>`
            : `
          <div class="workout-exercise-focus">
            ${Forja.screens.library?.avatarForExercise?.(ex, user) || ""}
            <div class="workout-exercise-muscles">
              <p class="t-eyebrow">Músculos envolvidos</p>
              ${primaryMuscles.length
                ? `<p class="t-small"><strong>Primários:</strong> ${primaryMuscles.map(escapeHtml).join(" · ")}</p>`
                : `<p class="t-small t-muted">Classificação primária indisponível.</p>`}
              ${secondaryMuscles.length
                ? `<p class="t-small t-muted"><strong>Auxiliares:</strong> ${secondaryMuscles.map(escapeHtml).join(" · ")}</p>` : ""}
            </div>
          </div>
          ${hasMedia ? `
            <div class="ex-media">
              ${ex.media.videoUrl
                ? `<video src="${ex.media.videoUrl}" controls playsinline muted loop preload="none"></video>`
                : `<img src="${ex.media.imageUrl}" alt="${escapeHtml(ex.name)}" loading="lazy">`}
            </div>` : ""}

          ${ex.instructions ? `<p class="ex-instructions">${escapeHtml(ex.instructions)}</p>` : ""}

          <div class="ex-target">
            <div><strong>${ex.sets}</strong><span>Séries</span></div>
            <div><strong>${escapeHtml(ex.reps)}</strong><span>Reps</span></div>
            <div><strong>${ex.rest}s</strong><span>Descanso</span></div>
          </div>

          ${suggestion ? `
            <div class="ex-suggestion">
              <strong>💡 Sugestão de carga:</strong> ${escapeHtml(String(suggestion.suggestedWeight))} kg × ${escapeHtml(String(suggestion.suggestedReps))} reps
              <br><span class="t-muted">${escapeHtml(suggestion.reason || "")}</span>
            </div>
          ` : ""}

          <div class="sets-host mt-4">
            ${setsArray.map((s, i) => setRow(ex, i, s)).join("")}
          </div>
          ${idx === activeIndex && !done && skippedIds.length === 0 && Forja.store.state.activeWorkoutStartedAt
            ? `<button class="btn ghost compact skip-exercise" type="button" data-skip-exercise="${escapeHtml(ex.id)}">Pular este exercício (1 vez)</button>` : ""}
          `}
        </div>
      </article>
    `;
  }

  function setRow(ex, setIdx, set) {
    const done = !!set;
    const lastW = set?.weight ?? ex.lastWeight ?? 20;
    const lastR = set?.reps ?? ex.lastReps ?? (Number(String(ex.reps).split("-")[0]) || 10);
    const lastRpe = set?.rpe ?? "";
    if (done) {
      // Compacto: S1 80kg × 8 (RPE 8)
      return `
        <div class="ex-set-row compact done">
          <span class="set-num done">S${setIdx + 1}</span>
          <span class="set-summary">${escapeHtml(String(set.weight))}kg × ${escapeHtml(String(set.reps))}${set.rpe ? ` · RPE ${escapeHtml(String(set.rpe))}` : ""}</span>
          <span class="check-btn done" aria-hidden="true">✓</span>
        </div>
      `;
    }
    return `
      <div class="ex-set-row compact">
        <span class="set-num">S${setIdx + 1}</span>
        <input type="number" min="0" step="0.5" inputmode="decimal" value="${lastW}" placeholder="kg" aria-label="Peso (kg)" data-set-input="weight" data-ex="${ex.id}" data-idx="${setIdx}">
        <input type="number" min="1" step="1" inputmode="numeric" value="${lastR}" placeholder="reps" aria-label="Repetições" data-set-input="reps" data-ex="${ex.id}" data-idx="${setIdx}">
        <input type="number" min="1" max="10" step="0.5" inputmode="decimal" value="${lastRpe}" placeholder="RPE" aria-label="RPE (opcional)" data-set-input="rpe" data-ex="${ex.id}" data-idx="${setIdx}">
        <button class="check-btn" data-log="${ex.id}" data-idx="${setIdx}" aria-label="Registrar série">+</button>
      </div>
    `;
  }

  // ---------- V1.2.0 — Cooldown helper ----------
  function computeCooldown(user) {
    const last = (Forja.store.state.sessions || []).find((s) => s.email === user.email);
    if (!last) return { show: false };
    const hoursAgo = Math.floor((Date.now() - new Date(last.finishedAt).getTime()) / 3600000);
    if (hoursAgo >= COOLDOWN_HOURS) return { show: false };
    return {
      show: true,
      hoursAgo,
      remaining: COOLDOWN_HOURS - hoursAgo,
    };
  }
  function isInCooldown(user) {
    return computeCooldown(user).show;
  }

  function openWorkoutShareDialog(session, summary) {
    if (!Forja.modal?.open) {
      toast("Treino salvo. O compartilhamento não está disponível neste navegador.", "error");
      Forja.router.go("history");
      return;
    }

    const escape = Forja.utils?.escapeHtml || ((value) => String(value ?? ""));
    const finishedAt = new Date(session.finishedAt);
    const dateLabel = finishedAt.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    const finishedTime = finishedAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    const startedTime = new Date(session.startedAt || finishedAt.getTime() - Number(session.durationSec || 0) * 1000)
      .toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    const timeLabel = `${startedTime}–${finishedTime}`;
    const volume = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 })
      .format(Number(summary.totalVolume || 0));
    const durationMinutes = Math.max(1, Math.round(Number(session.durationSec || 0) / 60));
    const exerciseCount = new Set(summary.sets.map((set) => set.exercise)).size;
    const previewMetrics = `
      <div class="workout-share-metrics">
        <span><strong>${volume}</strong><small>kg movimentados</small></span>
        <span><strong>${summary.sets.length}</strong><small>séries</small></span>
        <span><strong>${durationMinutes}</strong><small>minutos</small></span>
      </div>
    `;
    const html = `
      <div class="workout-share">
        <p class="t-small t-muted">Seu treino já foi salvo. Se quiser, tire ou escolha uma foto e compartilhe um card com seus resultados.</p>
        <div class="workout-share-card" data-share-preview>
          <img data-share-photo alt="" hidden>
          <div class="workout-share-overlay"></div>
          <div class="workout-share-content">
            <span class="workout-share-brand">FORJA <span>· TREINO CONCLUÍDO</span></span>
            <h3 data-share-title>${escape(session.dayName)}</h3>
            <p data-share-caption>${escape(dateLabel)} · ${escape(timeLabel)} · ${exerciseCount} exercícios · ${session.xp} XP</p>
            <p class="workout-share-custom-caption" data-share-custom-caption hidden></p>
            ${previewMetrics}
          </div>
        </div>
        <input data-share-photo-input type="file" accept="image/*" capture="environment" hidden>
        <label class="field">Nome do treino
          <input data-share-title-input type="text" maxlength="60" value="${escape(session.dayName)}">
        </label>
        <label class="field">Legenda
          <input data-share-caption-input type="text" maxlength="120" placeholder="Adicione uma legenda (opcional)">
        </label>
        <div class="row mt-3">
          <button class="btn ghost" data-share-choose type="button">📷 Tirar ou escolher foto</button>
          <button class="btn primary" data-share-submit type="button">Compartilhar resultados</button>
          <button class="btn ghost" data-share-dismiss type="button">Concluir sem compartilhar</button>
        </div>
      </div>
    `;
    let modal;
    let selectedFile = null;
    let previewUrl = null;
    let finished = false;
    const releasePreview = () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    };
    const goToHistory = () => {
      if (finished) return;
      finished = true;
      releasePreview();
      modal.close();
      Forja.router.go("history");
    };
    const onModalClose = () => {
      if (finished) return;
      finished = true;
      releasePreview();
      Forja.router.go("history");
    };
    modal = Forja.modal.open({
      title: "Seu treino merece registro",
      html,
      maxWidth: 520,
      onClose: onModalClose,
    });
    const root = modal.root;
    const input = root.querySelector("[data-share-photo-input]");
    const photo = root.querySelector("[data-share-photo]");
    const preview = root.querySelector("[data-share-preview]");
    const shareButton = root.querySelector("[data-share-submit]");
    const titleInput = root.querySelector("[data-share-title-input]");
    const captionInput = root.querySelector("[data-share-caption-input]");
    titleInput?.addEventListener("input", () => {
      const title = root.querySelector("[data-share-title]");
      if (title) title.textContent = titleInput.value.trim() || session.dayName;
    });
    captionInput?.addEventListener("input", () => {
      const caption = root.querySelector("[data-share-custom-caption]");
      if (!caption) return;
      caption.textContent = captionInput.value.trim();
      caption.hidden = !captionInput.value.trim();
    });
    root.querySelector("[data-share-choose]")?.addEventListener("click", () => input?.click());
    input?.addEventListener("change", () => {
      const file = input.files?.[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        toast("Escolha um arquivo de imagem válido.", "error");
        input.value = "";
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast("A foto deve ter no máximo 10 MB.", "error");
        input.value = "";
        return;
      }
      selectedFile = file;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = URL.createObjectURL(file);
      photo.src = previewUrl;
      photo.hidden = false;
      preview.classList.add("has-photo");
      input.value = "";
    });
    root.querySelector("[data-share-dismiss]")?.addEventListener("click", goToHistory);
    shareButton?.addEventListener("click", async () => {
      shareButton.disabled = true;
      shareButton.textContent = "Preparando imagem…";
      try {
        const blob = await createWorkoutShareImage({
          file: selectedFile,
          title: titleInput?.value.trim() || session.dayName,
          caption: captionInput?.value.trim() || "",
          date: dateLabel,
          time: timeLabel,
          durationMinutes,
          exerciseCount,
          setsCount: summary.sets.length,
          volume,
          xp: session.xp,
        });
        const filename = `forja-treino-${session.finishedAt.slice(0, 10)}.png`;
        const file = new File([blob], filename, { type: "image/png" });
        if (navigator.share && navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: "Treino concluído — FORJA" });
        } else {
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = filename;
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          toast("Card salvo. Agora você pode publicar ou enviar a imagem.", "success");
        }
        goToHistory();
      } catch (error) {
        if (error?.name !== "AbortError") {
          console.error("[FORJA workout share]", error);
          toast(error.message || "Não foi possível preparar o card. Tente novamente.", "error");
        }
      } finally {
        if (!finished) {
          shareButton.disabled = false;
          shareButton.textContent = "Compartilhar resultados";
        }
      }
    });
  }

  async function createWorkoutShareImage(data) {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Este navegador não permite criar o card de treino.");

    context.fillStyle = "#15151b";
    context.fillRect(0, 0, canvas.width, canvas.height);
    if (data.file) {
      const image = await loadWorkoutPhoto(data.file);
      const scale = Math.max(canvas.width / image.width, canvas.height / image.height);
      const width = image.width * scale;
      const height = image.height * scale;
      context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
    } else {
      const background = context.createLinearGradient(0, 0, canvas.width, canvas.height);
      background.addColorStop(0, "#25232b");
      background.addColorStop(1, "#111116");
      context.fillStyle = background;
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = "rgba(255, 107, 26, 0.16)";
      context.beginPath();
      context.arc(910, 260, 250, 0, Math.PI * 2);
      context.fill();
    }

    const overlay = context.createLinearGradient(0, 420, 0, canvas.height);
    overlay.addColorStop(0, "rgba(15,15,19,0.08)");
    overlay.addColorStop(0.35, "rgba(15,15,19,0.78)");
    overlay.addColorStop(1, "rgba(15,15,19,0.98)");
    context.fillStyle = overlay;
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.fillStyle = "#ff7a2f";
    context.font = "700 32px Arial";
    context.fillText("FORJA", 72, 100);
    context.fillStyle = "rgba(255,255,255,0.76)";
    context.font = "600 22px Arial";
    context.fillText("TREINO CONCLUÍDO", 72, 148);
    context.fillStyle = "#ffffff";
    context.font = "700 58px Arial";
    context.fillText(data.title.slice(0, 26), 72, 865);
    context.fillStyle = "rgba(255,255,255,0.7)";
    context.font = "400 24px Arial";
    context.fillText(`${data.date} · ${data.time} · ${data.exerciseCount} exercícios · ${data.xp} XP`.slice(0, 66), 72, 918);
    if (data.caption) {
      context.font = "400 24px Arial";
      context.fillText(data.caption.slice(0, 52), 72, 962);
    }

    const metrics = [
      [`${data.volume} kg`, "VOLUME"],
      [String(data.setsCount), "SÉRIES"],
      [`${data.durationMinutes} min`, "DURAÇÃO"],
    ];
    metrics.forEach(([value, label], index) => {
      const x = 72 + index * 320;
      context.fillStyle = "#ffffff";
      context.font = "700 38px Arial";
      context.fillText(value, x, 1040);
      context.fillStyle = "rgba(255,255,255,0.62)";
      context.font = "600 18px Arial";
      context.fillText(label, x, 1082);
    });
    context.fillStyle = "rgba(255,255,255,0.42)";
    context.font = "500 20px Arial";
    context.fillText("EVOLUÇÃO É CONSTRUÍDA TREINO A TREINO", 72, 1265);

    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("O card de treino não pôde ser criado.")), "image/png");
    });
  }

  function loadWorkoutPhoto(file) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      const url = URL.createObjectURL(file);
      image.onload = () => {
        URL.revokeObjectURL(url);
        resolve(image);
      };
      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Não foi possível carregar a foto selecionada."));
      };
      image.src = url;
    });
  }

  // ---------- Bind ----------
  function bind(user) {
    const pending = pendingCompletion(user);
    if (pending) {
      if (!pending.error) {
        document.querySelector("#wo-retry-finish")?.addEventListener("click", async (event) => {
          const button = event.currentTarget;
          button.disabled = true;
          try {
            await finishAtomic(pending);
          } catch (error) {
            console.error("[FORJA workout] Não foi possível confirmar o treino.", error);
            toast(error.message || "Não foi possível confirmar o treino. Tente novamente.", "error");
            button.disabled = false;
          }
        });
      }
      return;
    }
    document.querySelector("#wo-goto-settings")?.addEventListener("click", () => Forja.router.go("settings"));
    document.querySelector("#wo-upgrade")?.addEventListener("click", () => Forja.router.go("billing"));
    document.querySelector("#wo-home")?.addEventListener("click", () => Forja.router.go("dashboard"));

    // Seletor de dia (V1.1.1 — P1 fix: trocar dia agora re-renderiza imediatamente)
    document.querySelectorAll("[data-day]").forEach((b) => {
      b.addEventListener("click", () => {
        const newDay = Number(b.dataset.day);
        if (!Forja.store.state.activeWorkoutStartedAt && Forja.workoutEngine.isPlanDayLocked(user, newDay)) {
          Forja.store.set({ selectedWorkoutDay: newDay });
          Forja.ui.refreshCurrentRoute();
          return;
        }
        if (newDay === Number(Forja.store.state.selectedWorkoutDay || 0)) return;
        if (Forja.store.state.activeWorkoutStartedAt) {
          toast("Finalize o treino atual antes de trocar de dia.", "error");
          return;
        }
        expandedExerciseId = null;
        cleanup();
        Forja.store.state.workoutSkippedExerciseIds = [];
        pendingExerciseId = null;
        Forja.store.set({ selectedWorkoutDay: newDay, suggestionMap: {} });
        Forja.ui.refreshCurrentRoute();
      });
    });

    // Expand/collapse exercício
    document.querySelectorAll("[data-toggle]").forEach((h) => {
      h.addEventListener("click", () => {
        const id = h.dataset.toggle;
        if (h.closest(".ex-card")?.classList.contains("is-locked")) {
          toast("Conclua ou pule o exercício atual antes de avançar.", "error");
          return;
        }
        expandedExerciseId = expandedExerciseId === id ? null : id;
        // Re-render local apenas
        renderExerciseCards(user);
      });
    });

    // V1.1.1 — P1 fix: event delegation pra sobreviver a re-renders parciais.
    // V1.2.2-RC1: bloqueia registro de serie SEM Iniciar Treino e DURANTE descanso ativo.
    const pageRoot = document.querySelector(".page");
    pageRoot?.addEventListener("click", async (e) => {
      const skipButton = e.target.closest("[data-skip-exercise]");
      const logButton = e.target.closest("[data-log]");
      if ((skipButton || logButton) && pendingCompletion(user)) {
        toast("Confirme a finalização pendente antes de alterar o treino.", "error");
        Forja.ui.refreshCurrentRoute();
        return;
      }
      if (skipButton) {
        if (!Forja.store.state.activeWorkoutStartedAt) {
          toast("Inicie o treino antes de pular um exercício.", "error");
          return;
        }
        if (Forja.store.state.activeWorkoutPausedAt) {
          toast("Retome o treino antes de pular um exercício.", "error");
          return;
        }
        const day = user.activePlan.days[Number(Forja.store.state.selectedWorkoutDay || 0)];
        const active = getActiveExerciseIndex(day);
        const activeExercise = day?.exercises[active];
        if (!activeExercise || activeExercise.id !== skipButton.dataset.skipExercise || skippedWorkoutExerciseIds().length) {
          toast("Só é possível pular o exercício atual uma vez por treino.", "error");
          return;
        }
        const previousSkippedId = day.skippedExerciseId || null;
        day.skippedExerciseId = activeExercise.id;
        try {
          await Forja.repository.saveUser(user);
        } catch (error) {
          day.skippedExerciseId = previousSkippedId;
          toast(error.message || "Não foi possível registrar o pulo do exercício.", "error");
          return;
        }
        Forja.store.state.workoutSkippedExerciseIds = [activeExercise.id];
        const next = day.exercises.find((exercise, index) =>
          index > active && (exercise.logged || []).length < exercise.sets
        );
        expandedExerciseId = next?.id || null;
        Forja.ui.refreshCurrentRoute();
        return;
      }
      const b = logButton;
      if (!b || b.disabled) return;
      // (Bloco 6 da Spec) — exige Iniciar Treino antes de qualquer serie.
      if (!Forja.store.state.activeWorkoutStartedAt) {
        toast("Inicie o treino antes de registrar séries.", "error");
        return;
      }
      if (Forja.store.state.activeWorkoutPausedAt) {
        toast("Retome o treino antes de registrar séries.", "error");
        return;
      }
      // (Bloco 7 da Spec) — durante o descanso, proxima serie fica bloqueada.
      if (restActive) {
        toast("Aguarde o descanso terminar ou pressione Pular Descanso.", "error");
        return;
      }
      b.disabled = true;
      try {
        await registerSet(user, b.dataset.log, Number(b.dataset.idx));
      } finally {
        b.disabled = false;
      }
    });

    // V1.2.2-RC1: cooldown notice colapsavel (apenas UX).
    document.querySelector("[data-cooldown-toggle]")?.addEventListener("click", () => {
      const wrap = document.querySelector("[data-cooldown-notice]");
      if (!wrap) return;
      wrap.classList.toggle("is-collapsed");
      const btn = wrap.querySelector("[data-cooldown-toggle]");
      if (btn) btn.textContent = wrap.classList.contains("is-collapsed") ? "+" : "−";
    });

    // Finalizar treino
    document.querySelector("#wo-finish")?.addEventListener("click", async () => {
      if (pendingCompletion(user)) {
        toast("Confirme a finalização pendente antes de continuar.", "error");
        Forja.ui.refreshCurrentRoute();
        return;
      }
      const dayIdx = Number(Forja.store.state.selectedWorkoutDay || 0);
      const day = user.activePlan.days[dayIdx];
      const summary = Forja.workoutEngine.calculateSession(day);
      if (!summary.sets.length) return toast("Registre pelo menos uma série antes de finalizar.", "error");

      const duration = workoutElapsedSeconds();

      // V1.2.0 — Cooldown Opção B: registra a sessão, mas sem XP, sem streak update.
      const cooldownActive = isInCooldown(user);
      const session = {
        id: Forja.utils.id("session"),
        email: user.email,
        userId: user.id,
        dayName: day.name,
        sets: summary.sets,
        totalVolume: summary.totalVolume,
        xp: cooldownActive ? 0 : summary.xp,
        cooldown: cooldownActive,
        durationSec: duration,
        startedAt: Forja.store.state.activeWorkoutStartedAt || new Date(Date.now() - duration * 1000).toISOString(),
        finishedAt: new Date().toISOString(),
      };

      const finishBtn = document.querySelector("#wo-finish");
      const pauseBtn = document.querySelector("#wo-pause");
      finishBtn.disabled = true;
      if (pauseBtn) pauseBtn.disabled = true;
      finishBtn.textContent = "Salvando...";

      try {
        // V1.2.1-beta.1 — snapshot de conquistas ANTES de saber as novas
        // (para detectar diferença e disparar popup). Nao altera gamification.
        const prevSessions = Forja.store.state.sessions.filter((s) => s.email === user.email);
        const prevEval = Forja.gamification.evaluateBadges({ user, sessions: prevSessions });
        const prevCodes = new Set((prevEval.unlocked || []).map((b) => b.code));

        const allSessions = [session, ...prevSessions];
        const xpGain = cooldownActive ? 0 : summary.xp;
        const g = Forja.gamification.evaluateBadges({ user: { ...user, xp: (user.xp || 0) + xpGain }, sessions: allSessions });

        const newlyUnlocked = (g.unlocked || []).filter((b) => !prevCodes.has(b.code));
        if (atomicCompletionEnabled()) {
          const completedPlan = structuredClone(user.activePlan);
          const completedDay = completedPlan.days[dayIdx];
          completedDay.exercises.forEach((ex) => { ex.logged = []; });
          completedDay.skippedExerciseId = null;
          const pending = savePendingCompletion({
            version: 1, userId: user.id, session, summary,
            expectedPlan: user.activePlan, completedPlan,
            streak: g.streak, keepStreak: cooldownActive, newlyUnlocked,
          });
          await finishAtomic(pending);
          return;
        }

        await Forja.repository.saveSession(session);
        user.xp = (user.xp || 0) + xpGain;
        if (!cooldownActive) user.streak = g.streak;
        day.exercises.forEach((ex) => { ex.logged = []; });
        day.skippedExerciseId = null;

        // V1.2.1-beta.1 — diff de conquistas para celebração.
        await Forja.repository.saveUser(user);
        await refreshQuotaSafe();
        showCompletedWorkout(session, summary, newlyUnlocked, cooldownActive);
      } catch (e) {
        console.error("[FORJA workout] Falha ao finalizar treino.", e);
        toast(e.message || "Não foi possível finalizar o treino.", "error");
        finishBtn.disabled = false;
        if (pauseBtn) pauseBtn.disabled = false;
        finishBtn.textContent = "Finalizar treino";
        if (atomicCompletionEnabled() && pendingCompletion(user)) Forja.ui.refreshCurrentRoute();
      }
    });

    // Botão de iniciar treino (V1.1.1 — P1 fix: timer inicia INSTANTANEAMENTE)
    document.querySelector("#wo-start")?.addEventListener("click", () => {
      if (pendingCompletion(user)) {
        toast("Confirme a finalização pendente antes de iniciar outro treino.", "error");
        Forja.ui.refreshCurrentRoute();
        return;
      }
      Forja.store.state.workoutSkippedExerciseIds = [];
      pendingExerciseId = null;
      const day = user.activePlan.days[Number(Forja.store.state.selectedWorkoutDay || 0)];
      if (day) day.skippedExerciseId = null;
      Forja.repository.saveUser(user).catch((error) => {
        console.error("[FORJA workout] Falha ao iniciar estado da sessão.", error);
        toast("Não foi possível salvar o estado inicial do treino.", "error");
      });
      Forja.store.set({
        activeWorkoutStartedAt: new Date().toISOString(),
        activeWorkoutPausedAt: null,
        activeWorkoutPausedMs: 0,
        activeWorkoutNextAutoPauseSec: WORKOUT_MAX_MINUTES * 60,
      });
      Forja.analytics?.events?.workoutStarted?.(
        user.activePlan.days[Number(Forja.store.state.selectedWorkoutDay || 0)]?.name
      );
      // Força re-render da tela pra mostrar botão "Finalizar" e iniciar timer no DOM
      Forja.ui.refreshCurrentRoute();
      requestAnimationFrame(() => {
        document.querySelector(".ex-card.expanded")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    document.querySelector("#wo-pause")?.addEventListener("click", () => {
      const state = Forja.store.state;
      const now = Date.now();
      if (state.activeWorkoutPausedAt) {
        const pausedMs = Math.max(0, now - Date.parse(state.activeWorkoutPausedAt));
        const elapsed = workoutElapsedSeconds(now);
        Forja.store.set({
          activeWorkoutPausedAt: null,
          activeWorkoutPausedMs: (state.activeWorkoutPausedMs || 0) + pausedMs,
          activeWorkoutNextAutoPauseSec: Math.max(state.activeWorkoutNextAutoPauseSec || 0, elapsed + WORKOUT_MAX_MINUTES * 60),
        });
        timeoutWarningShown = false;
      } else {
        Forja.store.set({ activeWorkoutPausedAt: new Date(now).toISOString() });
      }
      Forja.ui.refreshCurrentRoute();
    });

    setRestingUiFlag(restActive);
    // Cronômetro só roda se o treino já foi iniciado
    if (Forja.store.state.activeWorkoutStartedAt) {
      startWorkoutTimer();
    }
    hydrateSuggestions(user);
  }

  async function finishAtomic(entry) {
    await Forja.repository.completeWorkoutAtomic(entry.pending);
    stopRest();
    Forja.store.set({ activeWorkoutStartedAt: null, activeWorkoutPausedAt: null, activeWorkoutPausedMs: 0 });
    global.localStorage.removeItem(entry.key);
    if (global.localStorage.getItem(entry.key) !== null) {
      throw new Error("Não foi possível limpar a confirmação pendente. Confirme novamente.");
    }
    await refreshQuotaSafe();
    showCompletedWorkout(entry.pending.session, entry.pending.summary, entry.pending.newlyUnlocked, entry.pending.keepStreak);
  }

  function showCompletedWorkout(session, summary, newlyUnlocked, cooldownActive) {
    try {
      Forja.analytics?.events?.workoutFinished?.({
        dayName: session.dayName, totalVolume: summary.totalVolume, xp: summary.xp,
        setsCount: summary.sets.length, durationSec: session.durationSec,
      });
    } catch (error) {
      console.error("[FORJA workout] Não foi possível registrar analytics.", error);
    }
    stopRest();
    cleanup();
    const msg = cooldownActive
      ? `🛌 Treino registrado · ${formatKg(summary.totalVolume)} kg (sem XP por cooldown).`
      : `💪 Treino finalizado: +${summary.xp} XP · ${formatKg(summary.totalVolume)} kg`;
    toast(msg, "success");
    Forja.store.set({ activeWorkoutStartedAt: null, activeWorkoutPausedAt: null, activeWorkoutPausedMs: 0 });
    if (newlyUnlocked.length && Forja.achievementPopup?.celebrateMany) {
      try {
        Forja.achievementPopup.celebrateMany(newlyUnlocked.map((b) => ({ ...b, icon: "🏆", xp: 50 })));
      } catch (_) {}
    }
    try {
      openWorkoutShareDialog(session, summary);
    } catch (error) {
      console.error("[FORJA workout] Não foi possível abrir o compartilhamento.", error);
      toast("Treino salvo, mas não foi possível abrir o compartilhamento.", "error");
      Forja.router.go("history");
    }
  }

  // ---------- Registrar uma série (V1.1.1 P1) ----------
  async function registerSet(user, exId, setIdx) {
    const day = user.activePlan.days[Number(Forja.store.state.selectedWorkoutDay || 0)];
    const ex = day?.exercises.find((x) => x.id === exId);
    if (!ex) return;
    if (getActiveExerciseIndex(day) !== day.exercises.indexOf(ex)) {
      toast("Conclua ou pule o exercício atual antes de registrar esta série.", "error");
      return;
    }
    const wInput = document.querySelector(`[data-set-input="weight"][data-ex="${exId}"][data-idx="${setIdx}"]`);
    const rInput = document.querySelector(`[data-set-input="reps"][data-ex="${exId}"][data-idx="${setIdx}"]`);
    const rpeInput = document.querySelector(`[data-set-input="rpe"][data-ex="${exId}"][data-idx="${setIdx}"]`);
    const weight = Number(wInput?.value || 0);
    const reps = Number(rInput?.value || 0);
    const rpeRaw = rpeInput?.value;
    const rpe = rpeRaw ? Number(rpeRaw) : null;
    if (!reps) { toast("Informe as repetições.", "error"); return; }
    const previousLogged = ex.logged;
    const previousWeight = ex.lastWeight;
    const previousReps = ex.lastReps;
    ex.logged = (ex.logged || []).slice();
    ex.logged[setIdx] = { weight, reps, rpe, at: new Date().toISOString() };
    ex.lastWeight = weight;
    ex.lastReps = reps;
    try {
      await Forja.repository.saveUser(user);
    } catch (error) {
      ex.logged = previousLogged;
      ex.lastWeight = previousWeight;
      ex.lastReps = previousReps;
      console.error("[FORJA workout] Falha ao salvar série.", error);
      toast("Não foi possível salvar a série. Tente novamente.", "error");
      return;
    }
    Forja.analytics?.events?.setLogged?.({ exercise: ex.name, weight, reps, rpe });
    startRest(ex.rest || 90, (ex.logged || []).length >= ex.sets);
    if ((ex.logged || []).length >= ex.sets) {
      const nextIndex = getActiveExerciseIndex(day);
      pendingExerciseId = day.exercises[nextIndex]?.id || ex.id;
    }
    renderExerciseCards(user);
  }

  // ---------- Círculo de progresso (V1.1.1 P1) ----------
  // Cores: 0% vermelho, ~50% laranja, 100% verde
  function progressRing(pct, doneCount, totalSets) {
    const safePct = Math.max(0, Math.min(100, Number(pct) || 0));
    const color = safePct >= 100 ? "var(--success, #22c55e)"
                : safePct >= 50  ? "var(--warn, #f59e0b)"
                                 : "var(--danger, #ef4444)";
    const radius = 18;
    const circ = 2 * Math.PI * radius;
    const offset = circ * (1 - safePct / 100);
    const center = doneCount >= totalSets && totalSets > 0
      ? "✓"
      : `${doneCount}/${totalSets}`;
    return `
      <div class="idx ring" aria-label="Progresso ${safePct}%" data-ring="${safePct}">
        <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
          <circle cx="22" cy="22" r="${radius}" fill="none" stroke="var(--surface-2, #2a2a2a)" stroke-width="3"/>
          <circle cx="22" cy="22" r="${radius}" fill="none" stroke="${color}" stroke-width="3"
            stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"
            stroke-linecap="round" transform="rotate(-90 22 22)"
            style="transition:stroke-dashoffset .35s ease, stroke .35s ease"/>
        </svg>
        <span class="ring-label">${center}</span>
      </div>
    `;
  }

  // ---------- Helpers locais ----------
  function renderExerciseCards(user) {
    const dayIdx = Number(Forja.store.state.selectedWorkoutDay || 0);
    const day = user.activePlan.days[dayIdx];
    document.querySelectorAll(".ex-card").forEach((card) => {
      const id = card.dataset.ex;
      const ex = day.exercises.find((x) => x.id === id);
      if (!ex) return;
      const exerciseIndex = day.exercises.indexOf(ex);
      const isExpanded = expandedExerciseId === ex.id;
      const logged = ex.logged || [];
      const done = logged.length >= ex.sets;
      const skipped = skippedWorkoutExerciseIds(day).includes(ex.id);
      const activeIndex = restActive
        ? day.exercises.findIndex((exercise) => exercise.id === expandedExerciseId)
        : getActiveExerciseIndex(day);
      const locked = !done && !skipped && activeIndex >= 0 && exerciseIndex !== activeIndex;
      card.classList.toggle("expanded", isExpanded);
      card.classList.toggle("done", done);
      card.classList.toggle("is-locked", locked);
      card.classList.toggle("is-skipped", skipped);
      const head = card.querySelector("[data-toggle]");
      if (head) head.setAttribute("aria-disabled", String(locked));
      const body = card.querySelector(".ex-body");
      if (locked || skipped) {
        if (body) body.innerHTML = `<p class="ex-locked-message">${locked
          ? "Conclua ou pule o exercício atual para liberar este movimento."
          : "Exercício pulado nesta sessão."}</p>`;
        return;
      }
      // V1.1.1 — Atualiza círculo de progresso por exercício
      const idxEl = card.querySelector(".idx");
      if (idxEl) {
        const pct = ex.sets > 0 ? Math.round((logged.length / ex.sets) * 100) : 0;
        idxEl.outerHTML = progressRing(pct, logged.length, ex.sets);
      }
      // V1.1.1 — P1 fix: re-renderiza linhas de séries (já registrada vira modo compacto)
      if (body) {
        const setsArray = Array.from({ length: ex.sets }).map((_, i) => logged[i] || null);
        const setsHost = body.querySelector(".sets-host")
          || (() => {
              // primeira vez: cria container; depois sempre só atualiza
              const wrap = document.createElement("div");
              wrap.className = "sets-host mt-4";
              body.appendChild(wrap);
              return wrap;
            })();
        setsHost.innerHTML = setsArray.map((s, i) => setRow(ex, i, s)).join("");
      }
    });
    // Atualiza meta
    const completedExercises = day.exercises.filter((ex) => (ex.logged || []).length >= ex.sets).length;
    const total = day.exercises.length;
    const plannedSets = day.exercises.reduce((sum, ex) => sum + (Number(ex.sets) || 0), 0);
    const loggedSets = day.exercises.reduce((sum, ex) => sum + (ex.logged || []).length, 0);
    const pct = plannedSets > 0 ? Math.round((loggedSets / plannedSets) * 100) : 0;
    const pctClass = Forja.utils?.pctClass?.(pct)
      || (pct >= 75 ? "is-green" : pct >= 30 ? "is-amber" : "is-red");
    const meta = document.querySelector(".workout-meta");
    if (meta) {
      const minis = meta.querySelectorAll(".mini strong");
      if (minis[1]) minis[1].textContent = `${completedExercises}/${total}`;
      if (minis[2]) {
        minis[2].textContent = `${pct}%`;
        minis[2].classList.remove("is-green", "is-amber", "is-red");
        minis[2].classList.add(pctClass);
      }
    }
    const bar = document.querySelector(".workout-hero .progress > .bar");
    if (bar) {
      bar.style.width = pct + "%";
      bar.parentElement.classList.remove("is-green", "is-amber", "is-red");
      bar.parentElement.classList.add(pctClass);
    }
  }

  function workoutElapsedSeconds(now = Date.now()) {
    const state = Forja.store.state;
    if (!state.activeWorkoutStartedAt) return 0;
    const end = state.activeWorkoutPausedAt ? Date.parse(state.activeWorkoutPausedAt) : now;
    return Math.max(0, Math.round((end - Date.parse(state.activeWorkoutStartedAt) - (state.activeWorkoutPausedMs || 0)) / 1000));
  }

  function startWorkoutTimer() {
    if (workoutIntervalId) return;
    const update = () => {
      const state = Forja.store.state;
      if (!state.activeWorkoutStartedAt) return;
      const elapsed = workoutElapsedSeconds();
      const el = document.querySelector("#wo-timer");
      if (el) el.textContent = formatTime(elapsed);

      const nextPause = state.activeWorkoutNextAutoPauseSec || WORKOUT_MAX_MINUTES * 60;
      if (!state.activeWorkoutPausedAt && elapsed >= nextPause - (WORKOUT_MAX_MINUTES - WORKOUT_WARN_MINUTES) * 60 && !timeoutWarningShown) {
        timeoutWarningShown = true;
        toast("⏱ Treino aberto há 2h. Lembre-se de finalizar.", "error");
      }

      if (!state.activeWorkoutPausedAt && elapsed >= nextPause) {
        const pausedAt = Date.parse(state.activeWorkoutStartedAt) + (state.activeWorkoutPausedMs || 0) + nextPause * 1000;
        Forja.store.set({ activeWorkoutPausedAt: new Date(pausedAt).toISOString() });
        toast("⏸ Treino pausado após 3h de atividade. Retome quando desejar.", "error");
        if (state.route === "workout") Forja.ui.refreshCurrentRoute();
      }
    };
    workoutIntervalId = setInterval(update, 1000);
    update();
  }

  function skippedWorkoutExerciseIds(day) {
    if (day?.skippedExerciseId) return [day.skippedExerciseId];
    const value = Forja.store.state.workoutSkippedExerciseIds;
    return Array.isArray(value) ? value : [];
  }

  function getActiveExerciseIndex(day) {
    if (!day?.exercises?.length) return -1;
    const skipped = new Set(skippedWorkoutExerciseIds(day));
    return day.exercises.findIndex((exercise) =>
      (exercise.logged || []).length < exercise.sets && !skipped.has(exercise.id)
    );
  }

  // V1.2.2-RC1: durante o descanso, restActive=true bloqueia a proxima serie.
  // Botao Pular Descanso e o termino natural desbloqueiam. "+30s" mantem o bloqueio.
  function setRestingUiFlag(active) {
    restActive = !!active;
    const page = document.querySelector(".page[data-workout-locked]");
    if (page) page.setAttribute("data-resting", active ? "true" : "false");
  }

  function stopRest() {
    clearInterval(restIntervalId);
    restIntervalId = null;
    restSeconds = 0;
    restDeadline = 0;
    restOwner = null;
    document.querySelector("#wo-rest")?.remove();
    setRestingUiFlag(false);
  }

  function clampRestPosition(host, x, y) {
    const probe = document.createElement("div");
    probe.className = "rest-safe-area";
    document.body.appendChild(probe);
    const safe = getComputedStyle(probe);
    const left = 12 + (parseFloat(safe.paddingLeft) || 0);
    const right = 12 + (parseFloat(safe.paddingRight) || 0);
    const top = 12 + (parseFloat(safe.paddingTop) || 0);
    const bottom = 12 + (parseFloat(safe.paddingBottom) || 0);
    probe.remove();
    const maxX = Math.max(left, global.innerWidth - host.offsetWidth - right);
    const maxY = Math.max(top, global.innerHeight - host.offsetHeight - bottom);
    host.style.left = `${Math.max(left, Math.min(maxX, x))}px`;
    host.style.top = `${Math.max(top, Math.min(maxY, y))}px`;
    host.style.bottom = "auto";
    const rect = host.getBoundingClientRect();
    const options = host.querySelector("[data-rest-options]");
    if (!options || options.hidden) return;
    const width = options.offsetWidth;
    const height = options.offsetHeight;
    let optionsX = rect.right + 10;
    let optionsY = rect.bottom - height;
    if (optionsX + width > global.innerWidth - right) {
      if (rect.left - 10 - width >= left) {
        optionsX = rect.left - 10 - width;
      } else {
        optionsX = Math.max(left, Math.min(global.innerWidth - right - width, rect.left));
        optionsY = rect.bottom + 10 + height <= global.innerHeight - bottom
          ? rect.bottom + 10
          : rect.top - 10 - height;
      }
    }
    optionsY = Math.max(top, Math.min(global.innerHeight - bottom - height, optionsY));
    options.style.left = `${optionsX - rect.left - host.clientLeft}px`;
    options.style.top = `${optionsY - rect.top - host.clientTop}px`;
    options.style.right = "auto";
    options.style.bottom = "auto";
  }

  function startRest(secs, advanceAfterRest = false) {
    stopRest();
    restSeconds = Math.max(0, Number(secs) || 0);
    if (restSeconds <= 0) return;
    restDeadline = Date.now() + restSeconds * 1000;
    restOwner = Forja.store.state.currentUserEmail;
    const host = document.createElement("div");
    host.id = "wo-rest";
    host.className = "rest-timer";
    host.innerHTML = `
      <button class="rest-drag" type="button" data-rest-drag aria-label="Mover cronômetro; use as setas do teclado">⠿</button>
      <button class="rest-timer-toggle" type="button" data-rest-toggle aria-expanded="false" aria-label="Abrir opções de descanso">
        <span class="label">Descanso</span><span class="time" data-rest-time>${formatTime(restSeconds)}</span><span class="rest-timer-hint">Opções</span>
      </button>
      <button class="rest-minimize" type="button" data-rest-minimize aria-label="Minimizar cronômetro">−</button>
      <div class="rest-timer-options" data-rest-options hidden>
        <button class="btn ghost compact" data-rest-skip type="button">Pular descanso</button>
        <button class="btn ghost compact" data-rest-plus type="button">+30s</button>
      </div>
    `;
    document.body.appendChild(host);
    setRestingUiFlag(true);
    const initialRect = host.getBoundingClientRect();
    clampRestPosition(host, initialRect.left, initialRect.top);
    const timeEl = host.querySelector("[data-rest-time]");
    const options = host.querySelector("[data-rest-options]");
    const drag = host.querySelector("[data-rest-drag]");
    drag.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      drag.setPointerCapture(event.pointerId);
      const rect = host.getBoundingClientRect();
      const offsetX = event.clientX - rect.left;
      const offsetY = event.clientY - rect.top;
      const move = (e) => clampRestPosition(host, e.clientX - offsetX, e.clientY - offsetY);
      const end = () => {
        drag.removeEventListener("pointermove", move);
        drag.removeEventListener("pointerup", end);
        drag.removeEventListener("pointercancel", end);
      };
      drag.addEventListener("pointermove", move);
      drag.addEventListener("pointerup", end);
      drag.addEventListener("pointercancel", end);
    });
    drag.addEventListener("keydown", (event) => {
      const movement = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[event.key];
      if (!movement) return;
      event.preventDefault();
      const rect = host.getBoundingClientRect();
      clampRestPosition(host, rect.left + movement[0], rect.top + movement[1]);
    });
    host.querySelector("[data-rest-minimize]").addEventListener("click", (event) => {
      const minimized = host.classList.toggle("is-minimized");
      event.currentTarget.textContent = minimized ? "+" : "−";
      event.currentTarget.setAttribute("aria-label", minimized ? "Restaurar cronômetro" : "Minimizar cronômetro");
      options.hidden = true;
      host.querySelector("[data-rest-toggle]").setAttribute("aria-expanded", "false");
      const rect = host.getBoundingClientRect();
      clampRestPosition(host, rect.left, rect.top);
    });
    host.querySelector("[data-rest-toggle]")?.addEventListener("click", (event) => {
      if (host.classList.contains("is-minimized")) {
        host.querySelector("[data-rest-minimize]").click();
        return;
      }
      const button = event.currentTarget;
      const open = options.hidden;
      options.hidden = !open;
      button.setAttribute("aria-expanded", String(open));
      const rect = host.getBoundingClientRect();
      clampRestPosition(host, rect.left, rect.top);
    });

    host.querySelector("[data-rest-skip]")?.addEventListener("click", () => {
      restSeconds = 0;
      finishRest();
    });
    host.querySelector("[data-rest-plus]")?.addEventListener("click", () => {
      restDeadline += 30000;
      restSeconds = Math.max(0, Math.ceil((restDeadline - Date.now()) / 1000));
      if (timeEl) timeEl.textContent = formatTime(restSeconds);
      // Importante (Spec): +30s NAO desbloqueia. restActive permanece true.
    });

    function finishRest() {
      stopRest();
      if (advanceAfterRest) {
        expandedExerciseId = pendingExerciseId || expandedExerciseId;
        pendingExerciseId = null;
        if (Forja.store.state.route === "workout") Forja.ui.refreshCurrentRoute();
      }
    }

    restIntervalId = setInterval(() => {
      restSeconds = Math.max(0, Math.ceil((restDeadline - Date.now()) / 1000));
      if (restSeconds <= 0) {
        toast("⏱ Descanso terminou. Vai!", "success");
        finishRest();
        return;
      }
      if (timeEl) timeEl.textContent = formatTime(restSeconds);
    }, 1000);
  }

  function cleanup() {
    // O treino e o descanso continuam ativos ao trocar de tela.
  }

  global.addEventListener("resize", () => {
    const host = document.querySelector("#wo-rest");
    if (!host) return;
    const rect = host.getBoundingClientRect();
    clampRestPosition(host, rect.left, rect.top);
  });

  Forja.store.subscribe((state) => {
    if (restOwner && (state.currentUserEmail !== restOwner || !state.activeWorkoutStartedAt)) stopRest();
    if (!state.activeWorkoutStartedAt) {
      clearInterval(workoutIntervalId);
      workoutIntervalId = null;
      timeoutWarningShown = false;
      expandedExerciseId = null;
      pendingExerciseId = null;
    }
  });

  async function hydrateSuggestions(user) {
    if (!user.activePlan?.days?.length) return;
    const day = user.activePlan.days[Number(Forja.store.state.selectedWorkoutDay || 0)];
    if (!day) return;
    const map = { ...(Forja.store.state.suggestionMap || {}) };
    for (const ex of day.exercises) {
      try {
        const history = await Forja.repository.getExerciseHistory(ex.name, 20);
        const isUpper = !/agachamento|leg press|perna|panturrilha|stiff|romeno|afundo|hip thrust/i.test(ex.name);
        const s = Forja.progressEngine.suggestNextLoad(history, {
          repsLow: 8,
          repsHigh: 12,
          isUpperBody: isUpper,
          lastWeight: ex.lastWeight || 20,
        });
        map[ex.id] = s;
      } catch (_) {}
    }
    // Atualiza diretamente o DOM (sem disparar render) pra evitar loop
    Object.entries(map).forEach(([exId, s]) => {
      const card = document.querySelector(`.ex-card[data-ex="${exId}"]`);
      if (!card) return;
      let slot = card.querySelector(".ex-suggestion");
      if (!slot) {
        const target = card.querySelector(".ex-target");
        if (target) {
          target.insertAdjacentHTML("afterend",
            `<div class="ex-suggestion"><strong>💡 Sugestão de carga:</strong> ${escapeHtml(String(s.suggestedWeight))} kg × ${escapeHtml(String(s.suggestedReps))} reps<br><span class="t-muted">${escapeHtml(s.reason || "")}</span></div>`
          );
        }
      } else {
        slot.innerHTML = `<strong>💡 Sugestão de carga:</strong> ${escapeHtml(String(s.suggestedWeight))} kg × ${escapeHtml(String(s.suggestedReps))} reps<br><span class="t-muted">${escapeHtml(s.reason || "")}</span>`;
      }
    });
    // Salva no store sem trigger de render (mutação direta) — store já vai ser persistido no próximo set
    Forja.store.state.suggestionMap = map;
  }

  async function refreshQuotaSafe() {
    try {
      if (Forja.repository.getQuotaStatus) await Forja.repository.getQuotaStatus();
    } catch (_) {}
  }

  function formatKg(v) {
    const n = Number(v) || 0;
    if (n >= 1000) return (n / 1000).toFixed(1) + "k";
    return String(Math.round(n));
  }

  Forja.screens = Forja.screens || {};
  Forja.screens.workout = { view, bind, cleanup };
})(window);
