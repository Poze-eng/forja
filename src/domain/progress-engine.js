/**
 * FORJA - Progress Engine
 * Calcula 1RM, sugere progressive overload, detecta PR e monta séries temporais.
 */
(function attachProgressEngine(global) {
  const Forja = global.Forja || (global.Forja = {});

  function estimate1RM(weight, reps) {
    const w = Number(weight) || 0;
    const r = Number(reps) || 0;
    if (w <= 0 || r <= 0) return 0;
    if (r === 1) return w;
    return +(w * (1 + r / 30)).toFixed(2);
  }

  function estimate1RM_Brzycki(weight, reps) {
    const w = Number(weight) || 0;
    const r = Number(reps) || 0;
    if (w <= 0 || r <= 0 || r > 12) return 0;
    return +(w * 36 / (37 - r)).toFixed(2);
  }

  function suggestNextLoad(history, target = {}) {
    const repsLow = target.repsLow || 8;
    const repsHigh = target.repsHigh || 12;
    const step = target.isUpperBody === false ? 5 : 2.5;

    if (!history || history.length === 0) {
      return { suggestedWeight: target.lastWeight || 20, suggestedReps: repsLow, reason: "Sem histórico suficiente. Comece conservador e refine após a primeira sessão." };
    }

    const lastDate = String(history[0].performed_at || history[0].performedAt || "").slice(0, 10);
    const lastSets = history.filter((item) => String(item.performed_at || item.performedAt || "").slice(0, 10) === lastDate);
    const maxWeight = Math.max(...lastSets.map((item) => Number(item.weight || 0)), 0);
    const setsAtMax = lastSets.filter((item) => Number(item.weight || 0) === maxWeight);
    const avgReps = setsAtMax.reduce((sum, item) => sum + Number(item.reps || 0), 0) / Math.max(1, setsAtMax.length);
    const avgRpe = setsAtMax.reduce((sum, item) => sum + (Number(item.rpe) || 7), 0) / Math.max(1, setsAtMax.length);
    const allTopRange = setsAtMax.every((item) => Number(item.reps || 0) >= repsHigh);
    const anyBelow = setsAtMax.some((item) => Number(item.reps || 0) < repsLow);

    if (allTopRange && avgRpe <= 8) {
      return { suggestedWeight: +(maxWeight + step).toFixed(1), suggestedReps: repsLow, reason: `Você fechou o topo da faixa com esforço controlado. Próximo passo: +${step} kg.` };
    }
    if (anyBelow || avgRpe >= 9.5) {
      return { suggestedWeight: +Math.max(0, maxWeight - step).toFixed(1), suggestedReps: repsLow, reason: `Esforço alto ou reps abaixo da faixa. Faça um deload de ${step} kg.` };
    }
    if (avgReps >= (repsLow + repsHigh) / 2) {
      return { suggestedWeight: +maxWeight.toFixed(1), suggestedReps: Math.min(repsHigh, Math.round(avgReps + 1)), reason: "Mantenha a carga e tente ganhar 1 repetição com técnica limpa." };
    }
    return { suggestedWeight: +maxWeight.toFixed(1), suggestedReps: Math.max(repsLow, Math.round(avgReps)), reason: "Mantenha a carga e consolide a execução antes de subir." };
  }

  function detectPR(currentSet, history) {
    if (!history || history.length === 0) return null;
    const current1RM = estimate1RM(currentSet.weight, currentSet.reps);
    const bestPrior = Math.max(...history.map((item) => Number(item.estimated_1rm) || estimate1RM(item.weight, item.reps)), 0);
    if (current1RM > bestPrior * 1.005) {
      return { type: "1rm", previous: bestPrior, current: current1RM, deltaPct: ((current1RM - bestPrior) / Math.max(1, bestPrior)) * 100 };
    }
    const bestWeight = Math.max(...history.map((item) => Number(item.weight) || 0), 0);
    if (Number(currentSet.weight || 0) > bestWeight) {
      return { type: "weight", previous: bestWeight, current: Number(currentSet.weight || 0) };
    }
    return null;
  }

  function volumeByMuscleGroup(sessions, library, days = 28) {
    const cutoff = Date.now() - days * 86400e3;
    const nameToGroup = Object.fromEntries(library.map((exercise) => [String(exercise.name || "").toLowerCase(), exercise.group]));
    const result = {};
    sessions.forEach((session) => {
      if (new Date(session.finishedAt).getTime() < cutoff) return;
      (session.sets || []).forEach((set) => {
        const group = nameToGroup[String(set.exercise || "").toLowerCase()] || set.group || "Outros";
        const volume = Number(set.weight || 0) * Number(set.reps || 0);
        result[group] = (result[group] || 0) + volume;
      });
    });
    return result;
  }

  function startOfWeek(date) {
    const base = new Date(date);
    const normalized = new Date(base.getFullYear(), base.getMonth(), base.getDate());
    const day = (normalized.getDay() + 6) % 7;
    normalized.setDate(normalized.getDate() - day);
    normalized.setHours(0, 0, 0, 0);
    return normalized;
  }

  function labelWeek(date) {
    return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}`;
  }

  function weeklyVolumeSeries(sessions, weeks = 8) {
    const currentWeekStart = startOfWeek(new Date());
    const buckets = [];
    for (let i = weeks - 1; i >= 0; i -= 1) {
      const start = new Date(currentWeekStart);
      start.setDate(start.getDate() - i * 7);
      const end = new Date(start);
      end.setDate(end.getDate() + 7);
      buckets.push({ start, end, label: labelWeek(start), volume: 0, sessions: 0 });
    }

    sessions.forEach((session) => {
      const time = new Date(session.finishedAt).getTime();
      const bucket = buckets.find((item) => time >= item.start.getTime() && time < item.end.getTime());
      if (!bucket) return;
      const volumeFromSets = (session.sets || []).reduce((sum, set) => sum + Number(set.weight || 0) * Number(set.reps || 0), 0);
      bucket.volume += volumeFromSets > 0 ? volumeFromSets : Number(session.totalVolume || 0);
      bucket.sessions += 1;
    });

    return buckets;
  }

  function exercise1RMSeries(history, limit = 12) {
    const byDay = {};
    history.forEach((item) => {
      const day = String(item.performed_at || item.performedAt || "").slice(0, 10);
      if (!day) return;
      const oneRM = Number(item.estimated_1rm) || estimate1RM(item.weight, item.reps);
      if (!byDay[day] || byDay[day] < oneRM) byDay[day] = oneRM;
    });
    return Object.entries(byDay)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-limit)
      .map(([date, oneRM]) => ({ date, oneRM: Math.round(oneRM * 10) / 10 }));
  }

  // V1.1.1 P4 — Tendências mensal e anual
  function monthlyVolumeSeries(sessions, months = 6) {
    const today = new Date();
    const buckets = [];
    for (let i = months - 1; i >= 0; i -= 1) {
      const start = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const end = new Date(today.getFullYear(), today.getMonth() - i + 1, 1);
      const label = `${String(start.getMonth() + 1).padStart(2, "0")}/${String(start.getFullYear()).slice(-2)}`;
      buckets.push({ start, end, label, volume: 0, sessions: 0 });
    }
    sessions.forEach((session) => {
      const time = new Date(session.finishedAt).getTime();
      const bucket = buckets.find((item) => time >= item.start.getTime() && time < item.end.getTime());
      if (!bucket) return;
      const v = (session.sets || []).reduce((sum, set) => sum + Number(set.weight || 0) * Number(set.reps || 0), 0);
      bucket.volume += v > 0 ? v : Number(session.totalVolume || 0);
      bucket.sessions += 1;
    });
    return buckets;
  }

  function yearlyVolumeSeries(sessions, years = 3) {
    const currentYear = new Date().getFullYear();
    const buckets = [];
    for (let i = years - 1; i >= 0; i -= 1) {
      const y = currentYear - i;
      buckets.push({ year: y, label: String(y), volume: 0, sessions: 0 });
    }
    sessions.forEach((session) => {
      const y = new Date(session.finishedAt).getFullYear();
      const bucket = buckets.find((b) => b.year === y);
      if (!bucket) return;
      const v = (session.sets || []).reduce((sum, set) => sum + Number(set.weight || 0) * Number(set.reps || 0), 0);
      bucket.volume += v > 0 ? v : Number(session.totalVolume || 0);
      bucket.sessions += 1;
    });
    return buckets;
  }

  function setCountSeries(sessions, periods, makeBucket) {
    const buckets = periods.map(makeBucket);
    sessions.forEach((session) => {
      const time = new Date(session.finishedAt).getTime();
      const bucket = buckets.find((item) => time >= item.start.getTime() && time < item.end.getTime());
      if (!bucket) return;
      bucket.sets += (session.sets || []).length;
      bucket.sessions += 1;
    });
    return buckets;
  }

  function weeklySetSeries(sessions, weeks = 8) {
    const currentWeekStart = startOfWeek(new Date());
    const periods = Array.from({ length: weeks }, (_, index) => weeks - index - 1);
    return setCountSeries(sessions, periods, (offset) => {
      const start = new Date(currentWeekStart);
      start.setDate(start.getDate() - offset * 7);
      const end = new Date(start);
      end.setDate(end.getDate() + 7);
      return { start, end, label: labelWeek(start), sets: 0, sessions: 0 };
    });
  }

  function monthlySetSeries(sessions, months = 6) {
    const today = new Date();
    const periods = Array.from({ length: months }, (_, index) => months - index - 1);
    return setCountSeries(sessions, periods, (offset) => {
      const start = new Date(today.getFullYear(), today.getMonth() - offset, 1);
      const end = new Date(today.getFullYear(), today.getMonth() - offset + 1, 1);
      const label = `${String(start.getMonth() + 1).padStart(2, "0")}/${String(start.getFullYear()).slice(-2)}`;
      return { start, end, label, sets: 0, sessions: 0 };
    });
  }

  function yearlySetSeries(sessions, years = 3) {
    const currentYear = new Date().getFullYear();
    const periods = Array.from({ length: years }, (_, index) => years - index - 1);
    return setCountSeries(sessions, periods, (offset) => {
      const year = currentYear - offset;
      return { start: new Date(year, 0, 1), end: new Date(year + 1, 0, 1), label: String(year), sets: 0, sessions: 0 };
    });
  }

  function bestLoadByExercise(sessions, limit = 10) {
    const best = new Map();
    sessions.forEach((session) => {
      (session.sets || []).forEach((set) => {
        const name = String(set.exercise || "").trim();
        const weight = Number(set.weight) || 0;
        const reps = Number(set.reps) || 0;
        if (!name || weight <= 0 || reps <= 0) return;
        const current = best.get(name);
        if (!current || weight > current.weight || (weight === current.weight && reps > current.reps)) {
          best.set(name, { name, weight, reps });
        }
      });
    });
    return Array.from(best.values()).sort((a, b) => b.weight - a.weight).slice(0, limit);
  }

  function exerciseLoadSeries(history, limit = 12) {
    const byDay = new Map();
    history.forEach((item) => {
      const date = String(item.performed_at || item.performedAt || "").slice(0, 10);
      const weight = Number(item.weight) || 0;
      const reps = Number(item.reps) || 0;
      if (!date || weight <= 0 || reps <= 0) return;
      const current = byDay.get(date);
      if (!current || weight > current.weight || (weight === current.weight && reps > current.reps)) {
        byDay.set(date, { date, weight, reps });
      }
    });
    return Array.from(byDay.values()).sort((a, b) => a.date.localeCompare(b.date)).slice(-limit);
  }

  // V1.1.1 P4 — Melhor 1RM estimado por exercício, em todas as sessões do usuário.
  // Retorna lista ordenada por 1RM desc.
  function best1RMByExercise(sessions, limit = 10) {
    const best = {};
    sessions.forEach((s) => {
      (s.sets || []).forEach((st) => {
        const name = st.exercise || "";
        if (!name) return;
        const rm = estimate1RM(st.weight, st.reps);
        if (!best[name] || rm > best[name]) best[name] = rm;
      });
    });
    return Object.entries(best)
      .map(([name, oneRM]) => ({ name, oneRM: Math.round(oneRM * 10) / 10 }))
      .sort((a, b) => b.oneRM - a.oneRM)
      .slice(0, limit);
  }

  Forja.progressEngine = {
    estimate1RM,
    estimate1RM_Brzycki,
    suggestNextLoad,
    detectPR,
    volumeByMuscleGroup,
    weeklyVolumeSeries,
    monthlyVolumeSeries,    // V1.1.1 P4
    yearlyVolumeSeries,     // V1.1.1 P4
    exercise1RMSeries,
    best1RMByExercise,      // V1.1.1 P4
    weeklySetSeries,
    monthlySetSeries,
    yearlySetSeries,
    bestLoadByExercise,
    exerciseLoadSeries,
  };
})(window);
